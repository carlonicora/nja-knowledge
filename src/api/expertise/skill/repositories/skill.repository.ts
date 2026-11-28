import { AbstractRepository, Neo4jService, SecurityService } from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { communityOfExpertiseMeta } from "../../community-of-expertise/entities/community-of-expertise.meta";
import { Skill, SkillDescriptor } from "../entities/skill";
import { skillMeta } from "../entities/skill.meta";
import { taxonomyMeta } from "../../taxonomy/entities/taxonomy.meta";
import { AccessCypher, isAdministratorRoles, userCanInCompany } from "../../access/access.cypher";

@Injectable()
export class SkillRepository extends AbstractRepository<Skill, typeof SkillDescriptor.relationships> {
  protected readonly descriptor = SkillDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated
  // - onModuleInit (creates constraints and indexes)
  //
  // `buildUserHasAccess()` is deliberately NOT overridden: a skill is readable
  // company-wide (the generated default). Write access is guarded in the
  // service through `managesAnyTaxonomyCommunity()`.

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

  /**
   * true when the current user manages the community of expertise of at least
   * one of the given taxonomies. A skill is owned by the communities its
   * taxonomies relate to.
   *
   * Company-joined: EVERY given taxonomy must belong to the caller's company
   * (the ids come from the request body and become COMPOSED_BY edges), so one
   * foreign id refuses the whole set, administrators included. Administrators
   * then skip the manager predicate. No CLS company: nothing is allowed.
   */
  async managesAnyTaxonomyCommunity(params: { taxonomyIds: string[] }): Promise<boolean> {
    if (params.taxonomyIds.length === 0) return false;
    if (!this.clsService.get("companyId")) return false;

    const isAdmin = isAdministratorRoles(this.clsService.get("roles"));
    const taxonomyIds = [...new Set(params.taxonomyIds)];

    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, taxonomyIds };
    query.query += `
      UNWIND $taxonomyIds AS taxonomyId
      OPTIONAL MATCH (${taxonomyMeta.nodeName}:${taxonomyMeta.labelName} {id: taxonomyId})-[:BELONGS_TO]->(company)
      WITH collect(${taxonomyMeta.nodeName}) AS taxonomies
      RETURN size(taxonomies) = size($taxonomyIds)
        AND ${
          isAdmin
            ? `true`
            : `any(t IN taxonomies WHERE EXISTS {
          MATCH (t)-[:RELATES_TO]->(coe:${communityOfExpertiseMeta.labelName})
          WHERE ${AccessCypher.communityManaged("coe")}
        })`
        } AS ok
    `;
    const [ok] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.ok === true,
    });
    return ok === true;
  }

  /** Update the `proficiency` edge property of an existing HAS_SKILL edge. */
  async updateProficiency(params: { id: string; userId: string; proficiency: string }): Promise<void> {
    const query = this.neo4j.initQuery();
    query.queryParams = {
      ...query.queryParams,
      id: params.id,
      userId: params.userId,
      proficiency: params.proficiency,
    };
    query.query += `
      MATCH (user:User {id: $userId})-[r:HAS_SKILL]->(${skillMeta.nodeName}:${skillMeta.labelName} {id: $id})-[:BELONGS_TO]->(company)
      SET r.proficiency = $proficiency, r.updatedAt = datetime()
      RETURN ${skillMeta.nodeName}
    `;
    await this.neo4j.writeOne(query);
  }

  /** Store the merged translation JSON string through the inherited patch path. */
  async patchTranslations(params: { id: string; translation: string }): Promise<void> {
    await this.patch({ id: params.id, translation: params.translation });
  }
}
