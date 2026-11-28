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
import { clusterMeta } from "../../cluster/entities/cluster.meta";
import { CommunityOfExpertise } from "../entities/community-of-expertise";
import { CommunityOfExpertiseDescriptor } from "../entities/community-of-expertise";
import { communityOfExpertiseMeta } from "../entities/community-of-expertise.meta";

/**
 * The three user -> community edges. A closed union: the value is never user
 * input, so interpolating it into the Cypher is safe. Every id stays a $param.
 */
export type CommunityUserEdge = "HAS_EXPERTISE" | "MANAGES" | "REQUESTED_ACCESS_TO";

@Injectable()
export class CommunityOfExpertiseRepository extends AbstractRepository<
  CommunityOfExpertise,
  typeof CommunityOfExpertiseDescriptor.relationships
> {
  protected readonly descriptor = CommunityOfExpertiseDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)

  /**
   * Only members and managers (direct, or through the cluster chain) ever see a
   * community. Administrators bypass the predicate entirely.
   */
  protected buildUserHasAccess(): string {
    const { nodeName } = this.descriptor.model;
    if (isAdministratorRoles(this.clsService.get("roles"))) return `WITH ${nodeName}`;
    return `WITH ${nodeName}
      WHERE ${AccessCypher.communityReadable(nodeName)}
      WITH ${nodeName}`;
  }

  /**
   * Directory: every community of the company, with NO access predicate — this
   * is the list people browse to find a community to request access to.
   */
  async findDirectory(params: { cursor: JsonApiCursorInterface }): Promise<CommunityOfExpertise[]> {
    const query = this.neo4j.initQuery({
      serialiser: CommunityOfExpertiseDescriptor.model,
      cursor: params.cursor,
    });
    query.query += `
      ${this.buildDefaultMatch()}
      ${buildListOrderByClause({
        nodeAlias: communityOfExpertiseMeta.nodeName,
        defaultOrderBy: codeOrderBy(`${communityOfExpertiseMeta.nodeName}.name ASC`),
      })}
      {CURSOR}
      ${this.buildReturnStatement()}
    `;
    return this.neo4j.readMany(query);
  }

  /**
   * Write-side access check. Utility query: a scalar boolean, read through
   * `readScalars()`.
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
   * C5 `clusterManaged` on a cluster, read from here rather than through
   * ClusterRepository so creating a community does not couple the two features.
   * Administrators skip the predicate but not the company join: a cluster of
   * another company answers false for everyone.
   */
  async clusterManaged(params: { clusterId: string }): Promise<boolean> {
    return userCanInCompany({
      neo4j: this.neo4j,
      clsService: this.clsService,
      labelName: clusterMeta.labelName,
      id: params.clusterId,
      predicate: AccessCypher.clusterManaged,
    });
  }

  /** Generic user -> community edge writer. `role` only lands on HAS_EXPERTISE. */
  async setUserEdge(params: { id: string; userId: string; edge: CommunityUserEdge; role?: string }): Promise<void> {
    const nodeName = communityOfExpertiseMeta.nodeName;
    const query = this.neo4j.initQuery();
    query.queryParams = {
      ...query.queryParams,
      id: params.id,
      userId: params.userId,
      role: params.role ?? null,
    };
    query.query += `
      MATCH (${nodeName}:${communityOfExpertiseMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      MATCH (user:User {id: $userId})-[:BELONGS_TO]->(company)
      MERGE (user)-[r:${params.edge}]->(${nodeName})
      ON CREATE SET r.createdAt = datetime()
      SET r.updatedAt = datetime()
      ${params.edge === "HAS_EXPERTISE" && params.role !== undefined ? `SET r.role = $role` : ``}
      RETURN ${nodeName}
    `;
    await this.neo4j.writeOne(query);
  }

  async deleteUserEdge(params: { id: string; userId: string; edge: CommunityUserEdge }): Promise<void> {
    const nodeName = communityOfExpertiseMeta.nodeName;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, userId: params.userId };
    query.query += `
      MATCH (user:User {id: $userId})-[r:${params.edge}]->(${nodeName}:${communityOfExpertiseMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      DELETE r
      RETURN ${nodeName}
    `;
    await this.neo4j.writeOne(query);
  }

  /**
   * A community always keeps at least one manager — the service reads this before
   * removing one. Company-joined through `initQuery()`: the id is not a user
   * anchor, so without `-[:BELONGS_TO]->(company)` another company's community
   * would answer. The count is read through `readScalars()`.
   */
  async countManagers(params: { id: string }): Promise<number> {
    const nodeName = communityOfExpertiseMeta.nodeName;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (${nodeName}:${communityOfExpertiseMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      MATCH (${nodeName})<-[:MANAGES]-(:User)
      RETURN count(*) AS total
    `;
    const [total] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => Number(row.total ?? 0),
    });
    return total ?? 0;
  }

  /** true when the parent community sits in the cluster chain of `clusterId`. Company-joined on both ends. */
  async parentInChain(params: { clusterId: string; parentId: string }): Promise<boolean> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, clusterId: params.clusterId, parentId: params.parentId };
    query.query += `
      MATCH (c:${clusterMeta.labelName} {id: $clusterId})-[:BELONGS_TO]->(company)
      MATCH (p:${communityOfExpertiseMeta.labelName} {id: $parentId})-[:BELONGS_TO]->(company)
      MATCH (p)-[:PART_OF]->(pc:${clusterMeta.labelName})
      RETURN EXISTS { MATCH (c)-[:INSIDE*0..]->(pc) } AS ok
    `;
    const [ok] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.ok === true,
    });
    return ok === true;
  }

  /** Access is requested community-by-community, but only from inside its cluster. Company-joined. */
  async userIsMemberOfCluster(params: { id: string; userId: string }): Promise<boolean> {
    const nodeName = communityOfExpertiseMeta.nodeName;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, userId: params.userId };
    query.query += `
      MATCH (${nodeName}:${communityOfExpertiseMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      MATCH (${nodeName})-[:PART_OF]->(c:${clusterMeta.labelName})
      RETURN EXISTS { MATCH (:User {id: $userId})-[:PART_OF]->(c) } AS ok
    `;
    const [ok] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.ok === true,
    });
    return ok === true;
  }
}
