import {
  AbstractRepository,
  buildListOrderByClause,
  codeOrderBy,
  JsonApiCursorInterface,
  Neo4jService,
  SecurityService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AccessCypher, isAdministratorRoles, userCanInCompany } from "../../access/access.cypher";
import { Cluster, ClusterDescriptor } from "../entities/cluster";
import { clusterMeta } from "../entities/cluster.meta";

/** The user→cluster edges this repository is allowed to write. Closed union, never user input. */
export type ClusterUserEdge = "PART_OF" | "MANAGES" | "REQUESTED_ACCESS_TO";

@Injectable()
export class ClusterRepository extends AbstractRepository<Cluster, typeof ClusterDescriptor.relationships> {
  protected readonly descriptor = ClusterDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)

  /**
   * Read-side access predicate. Injected by the framework into find/findById/
   * findByIds/findByRelated, so a cluster the current user cannot read never
   * leaves Neo4j. Administrators and company administrators bypass it.
   */
  protected buildUserHasAccess(): string {
    const { nodeName } = this.descriptor.model;
    if (isAdministratorRoles(this.clsService.get("roles"))) return `WITH ${nodeName}`;
    return `WITH ${nodeName}
      WHERE ${AccessCypher.clusterReadable(nodeName)}
      WITH ${nodeName}`;
  }

  /**
   * MERGE the company's Global cluster; idempotent.
   *
   * `company` is bound by `initQuery()` only when the CLS carries a companyId,
   * so without one there is nothing to attach the cluster to and the MERGE is
   * skipped rather than creating an orphan node.
   */
  async ensureGlobal(): Promise<void> {
    if (!this.clsService.get("companyId")) return;

    const query = this.neo4j.initQuery();
    query.query += `
      MERGE (${clusterMeta.nodeName}:${clusterMeta.labelName} {isGlobal: true})-[:BELONGS_TO]->(company)
      ON CREATE SET ${clusterMeta.nodeName}.id = randomUUID(),
        ${clusterMeta.nodeName}.name = "Global",
        ${clusterMeta.nodeName}.createdAt = datetime(),
        ${clusterMeta.nodeName}.updatedAt = datetime()
      RETURN ${clusterMeta.nodeName}
    `;
    await this.neo4j.writeOne(query);
  }

  /**
   * Directory: every cluster of the company, with NO access predicate, so a user
   * can discover clusters they are not a member of and request access to them.
   * Company filtering still applies through buildDefaultMatch().
   */
  async findDirectory(params: { cursor: JsonApiCursorInterface }): Promise<Cluster[]> {
    const query = this.neo4j.initQuery({ serialiser: ClusterDescriptor.model, cursor: params.cursor });
    query.query += `
      ${this.buildDefaultMatch()}
      ${buildListOrderByClause({
        nodeAlias: clusterMeta.nodeName,
        defaultOrderBy: codeOrderBy(`${clusterMeta.nodeName}.name ASC`),
      })}
      {CURSOR}
      ${this.buildReturnStatement()}
    `;
    return this.neo4j.readMany(query);
  }

  /**
   * Write-side access check. A boolean utility read: scalar projections go
   * through `readScalars()` (entity reads always go through readOne/readMany).
   */
  async userCan(params: { id: string; predicate: (n: string) => string }): Promise<boolean> {
    // Company-joined: an id of another company's node answers false, administrators included.
    return userCanInCompany({
      neo4j: this.neo4j,
      clsService: this.clsService,
      labelName: this.descriptor.model.labelName,
      id: params.id,
      predicate: params.predicate,
    });
  }

  /**
   * Scalar projection: is this cluster the company's Global root?
   *
   * Company-joined through `initQuery()` + `-[:BELONGS_TO]->(company)`: the id
   * alone is not an anchor, so without the join a cluster of another company
   * would answer. The boolean still comes off the raw record — the accepted
   * pattern for scalar utility reads.
   */
  async isGlobal(params: { id: string }): Promise<boolean> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (c:${clusterMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN coalesce(c.isGlobal, false) AS g
    `;
    const [g] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.g === true,
    });
    return g === true;
  }

  /**
   * true when parentId is the cluster itself or one of its descendants (would
   * create a cycle). Both ends are company-joined, so the walk can never leave
   * the caller's company.
   */
  async wouldCycle(params: { id: string; parentId: string }): Promise<boolean> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, parentId: params.parentId };
    query.query += `
      MATCH (p:${clusterMeta.labelName} {id: $parentId})-[:BELONGS_TO]->(company)
      RETURN EXISTS { MATCH (p)-[:INSIDE*0..]->(:${clusterMeta.labelName} {id: $id})-[:BELONGS_TO]->(company) } AS cyc
    `;
    const [cyc] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.cyc === true,
    });
    return cyc === true;
  }

  /**
   * Generic user→cluster edge writer (PART_OF | MANAGES | REQUESTED_ACCESS_TO).
   * `edge` is a closed union, never user input — the interpolation is safe; every
   * id stays a `$param`. Both nodes are matched through `company`, so an edge can
   * never cross a company boundary.
   */
  async setUserEdge(params: { id: string; userId: string; edge: ClusterUserEdge }): Promise<void> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, userId: params.userId };
    query.query += `
      MATCH (${clusterMeta.nodeName}:${clusterMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      MATCH (user:User {id: $userId})-[:BELONGS_TO]->(company)
      MERGE (user)-[r:${params.edge}]->(${clusterMeta.nodeName})
      ON CREATE SET r.createdAt = datetime()
      SET r.updatedAt = datetime()
      RETURN ${clusterMeta.nodeName}
    `;
    await this.neo4j.writeOne(query);
  }

  /** Generic user→cluster edge remover. Same safety notes as setUserEdge. */
  async deleteUserEdge(params: { id: string; userId: string; edge: ClusterUserEdge }): Promise<void> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, userId: params.userId };
    query.query += `
      MATCH (user:User {id: $userId})-[r:${params.edge}]->(${clusterMeta.nodeName}:${clusterMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      DELETE r
      RETURN ${clusterMeta.nodeName}
    `;
    await this.neo4j.writeOne(query);
  }
}
