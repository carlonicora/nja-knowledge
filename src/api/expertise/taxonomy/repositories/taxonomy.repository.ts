import { AbstractRepository, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { communityOfExpertiseMeta } from "../../community-of-expertise/entities/community-of-expertise.meta";
import { Taxonomy, TaxonomyDescriptor } from "../entities/taxonomy";
import { taxonomyMeta } from "../entities/taxonomy.meta";
import { AccessCypher, userCanInCompany } from "../../access/access.cypher";

@Injectable()
export class TaxonomyRepository extends AbstractRepository<Taxonomy, typeof TaxonomyDescriptor.relationships> {
  protected readonly descriptor = TaxonomyDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)
  //
  // `buildUserHasAccess()` is deliberately NOT overridden: a taxonomy is
  // readable company-wide (the generated default). Write access is guarded in
  // the service through `managesCommunity()`.

  /**
   * true when the taxonomy already hangs off a parent.
   * A taxonomy tree has exactly two levels, so a child can never be a parent.
   *
   * Company-joined through `initQuery()` + `-[:BELONGS_TO]->(company)` — the id
   * is not a user anchor, so without the join a taxonomy of another company
   * would answer. The boolean still comes off the raw record (accepted pattern).
   */
  async hasParent(params: { id: string }): Promise<boolean> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (${taxonomyMeta.nodeName}:${taxonomyMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN EXISTS { MATCH (${taxonomyMeta.nodeName})-[:CHILD_OF]->(:${taxonomyMeta.labelName}) } AS ok
    `;
    const [ok] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.ok === true,
    });
    return ok === true;
  }

  /** true when at least one taxonomy declares this one as its parent. Company-joined. */
  async hasChildren(params: { id: string }): Promise<boolean> {
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (${taxonomyMeta.nodeName}:${taxonomyMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN EXISTS { MATCH (${taxonomyMeta.nodeName})<-[:CHILD_OF]-(:${taxonomyMeta.labelName}) } AS ok
    `;
    const [ok] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.ok === true,
    });
    return ok === true;
  }

  /**
   * true when the taxonomy belongs to the caller's company. A parent id arrives in
   * the request body and the inherited create/put link it by id alone, so a
   * taxonomy of another company must be refused before that.
   */
  async isInCompany(params: { id: string }): Promise<boolean> {
    return userCanInCompany({
      neo4j: this.neo4j,
      clsService: this.clsService,
      labelName: taxonomyMeta.labelName,
      id: params.id,
      predicate: () => "true",
    });
  }

  /**
   * true when the current user manages the community of expertise (C5 `communityManaged`).
   * Company-joined: a community of another company answers false, administrators included.
   */
  async managesCommunity(params: { communityOfExpertiseId: string }): Promise<boolean> {
    return userCanInCompany({
      neo4j: this.neo4j,
      clsService: this.clsService,
      labelName: communityOfExpertiseMeta.labelName,
      id: params.communityOfExpertiseId,
      predicate: AccessCypher.communityManaged,
    });
  }

  /** Write-side access check (C5). Utility boolean, read through `readScalars()`. */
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

  /** Store the merged translation JSON string through the inherited patch path. */
  async patchTranslations(params: { id: string; translation: string }): Promise<void> {
    await this.patch({ id: params.id, translation: params.translation });
  }
}
