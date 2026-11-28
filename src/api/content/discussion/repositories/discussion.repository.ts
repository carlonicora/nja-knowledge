import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  AbstractRepository,
  FinalisationRunCypher,
  Neo4jService,
  SecurityService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Discussion, DiscussionDescriptor } from "../entities/discussion";
import { communityOfExpertiseMeta } from "../../../expertise/community-of-expertise/entities/community-of-expertise.meta";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { AccessCypher, isAdministratorRoles } from "../../../expertise/access/access.cypher";

@Injectable()
export class DiscussionRepository extends AbstractRepository<Discussion, typeof DiscussionDescriptor.relationships> {
  protected readonly descriptor = DiscussionDescriptor;

  constructor(neo4j: Neo4jService, securityService: SecurityService, clsService: ClsService) {
    super(neo4j, securityService, clsService);
  }

  /**
   * Read access (spec §4.1): knowledge status, member/manager of the containing
   * community of expertise, or expert through the skill path. Administrators
   * bypass. The framework skips this entirely for automated jobs
   * (`SecurityService.userHasAccess`), so the processors still see everything.
   */
  protected buildUserHasAccess(): string {
    const { nodeName } = this.descriptor.model;
    if (isAdministratorRoles(this.clsService.get("roles"))) return `WITH ${nodeName}`;
    return `WITH ${nodeName}
      WHERE ${AccessCypher.contentReadable(nodeName)}
      WITH ${nodeName}`;
  }

  /**
   * Write-side predicate check. Booleans only — the established raw-record utility-query pattern.
   *
   * Company-joined through `initQuery()`: the id alone is not an anchor, so without the join another
   * company's node would answer (and the administrator bypass would pass it). Administrators still
   * bypass the predicate, never the company.
   */
  async userCan(params: { id: string; predicate: (n: string) => string }): Promise<boolean> {
    if (!this.clsService.get("companyId")) return false;
    const { nodeName, labelName } = this.descriptor.model;
    const isAdministrator = isAdministratorRoles(this.clsService.get("roles"));
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN ${isAdministrator ? "true" : params.predicate(nodeName)} AS allowed
    `;
    const [allowed] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.allowed === true,
    });
    return allowed === true;
  }

  /**
   * Promotion gate: manager of any community of expertise inside the Global cluster OF THE CALLER'S
   * COMPANY. Company-joined: managing another company's Global cluster grants nothing here.
   */
  async isGlobalManager(): Promise<boolean> {
    if (isAdministratorRoles(this.clsService.get("roles"))) return true;
    if (!this.clsService.get("companyId")) return false;
    const query = this.neo4j.initQuery();
    query.query += `
      RETURN EXISTS {
        MATCH (:User {id: $currentUserId})-[:MANAGES]->(:CommunityOfExpertise)-[:PART_OF]->(global:Cluster)-[:BELONGS_TO]->(company)
        WHERE coalesce(global.isGlobal, false) = true
      } AS allowed
    `;
    const [allowed] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.allowed === true,
    });
    return allowed === true;
  }

  /**
   * Creation gate: the author must be a member or a manager of the chosen community of expertise.
   * Company-joined: a community of another company never answers, administrators included.
   */
  async userIsInCommunity(params: { communityOfExpertiseId: string }): Promise<boolean> {
    if (!this.clsService.get("companyId")) return false;
    const { nodeName, labelName } = communityOfExpertiseMeta;
    const isAdministrator = isAdministratorRoles(this.clsService.get("roles"));
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.communityOfExpertiseId };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN ${isAdministrator ? "true" : AccessCypher.communityReadable(nodeName)} AS allowed
    `;
    const [allowed] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.allowed === true,
    });
    return allowed === true;
  }

  /**
   * True when every taxonomy id belongs to the caller's company. The generic create/put link related
   * ids without a company check, so the services refuse a foreign taxonomy before writing.
   */
  async taxonomiesInCompany(params: { ids: string[] }): Promise<boolean> {
    if (params.ids.length === 0) return true;
    if (!this.clsService.get("companyId")) return false;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, ids: params.ids };
    query.query += `
      UNWIND $ids AS taxonomyId
      OPTIONAL MATCH (taxonomy:${taxonomyMeta.labelName} {id: taxonomyId})-[:BELONGS_TO]->(company)
      RETURN count(DISTINCT taxonomyId) = count(DISTINCT taxonomy) AS allowed
    `;
    const [allowed] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.allowed === true,
    });
    return allowed === true;
  }

  async updateStatus(params: { id: string; status: string }): Promise<void> {
    await this.patch({ id: params.id, status: params.status });
  }

  async updateAiStatus(params: { id: string; aiStatus: string }): Promise<void> {
    await this.patch({ id: params.id, aiStatus: params.aiStatus });
  }

  /**
   * A write of the finalisation run `runToken` names (claimed by the library's
   * `ChunkService.enqueueContentFinalisation`): lock, then token check, then the write, in one
   * statement. Returns false when the run was superseded or ended, and nothing was written.
   */
  async updateAiStatusForRun(params: {
    id: string;
    runToken: string;
    aiStatus: string;
    markStarted?: boolean;
  }): Promise<boolean> {
    const { nodeName } = this.descriptor.model;
    return this.writeForRun({
      id: params.id,
      runToken: params.runToken,
      assignments: [
        `${nodeName}.aiStatus = $aiStatus`,
        ...(params.markStarted ? [FinalisationRunCypher.markStarted(nodeName)] : []),
      ],
      params: { aiStatus: params.aiStatus },
    });
  }

  /** The run's result: abstract, tl;dr and final status in one token-checked write. */
  async completeRun(params: {
    id: string;
    runToken: string;
    abstract: string;
    tldr: string;
    aiStatus: string;
  }): Promise<boolean> {
    const { nodeName } = this.descriptor.model;
    return this.writeForRun({
      id: params.id,
      runToken: params.runToken,
      assignments: [`${nodeName}.abstract = $abstract`, `${nodeName}.tldr = $tldr`, `${nodeName}.aiStatus = $aiStatus`],
      params: { abstract: params.abstract, tldr: params.tldr, aiStatus: params.aiStatus },
    });
  }

  private async writeForRun(params: {
    id: string;
    runToken: string;
    assignments: string[];
    params: Record<string, unknown>;
  }): Promise<boolean> {
    const { nodeName } = this.descriptor.model;
    const query = this.neo4j.initQuery();
    query.queryParams = {
      ...query.queryParams,
      ...params.params,
      searchValue: params.id,
      runToken: params.runToken,
    };
    query.query += `
      ${this.buildDefaultMatch({ searchField: "id" })}
      ${FinalisationRunCypher.guard(nodeName)}
      SET ${[...params.assignments, `${nodeName}.updatedAt = datetime()`].join(", ")}
      RETURN ${nodeName}.id AS id
    `;
    const rows = await this.neo4j.writeScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.id,
    });
    return rows.length > 0;
  }

  async patchTranslations(params: {
    id: string;
    translation: string;
    abstractTranslation: string;
    tldrTranslation: string;
  }): Promise<void> {
    await this.patch({
      id: params.id,
      translation: params.translation,
      abstractTranslation: params.abstractTranslation,
      tldrTranslation: params.tldrTranslation,
    });
  }

  /** Record the current user as an editor of the discussion (`(:User)-[:EDITED]->(:Discussion)`). */
  async addEditor(params: { id: string; userId: string }): Promise<void> {
    const { nodeName, labelName } = this.descriptor.model;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, userId: params.userId };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $id})-[:BELONGS_TO]->(company)
      MATCH (editor:User {id: $userId})-[:BELONGS_TO]->(company)
      MERGE (editor)-[edited:EDITED]->(${nodeName})
      ON CREATE SET edited.createdAt = datetime()
      SET edited.updatedAt = datetime()
    `;
    await this.neo4j.writeOne(query);
  }

  /** `(:Discussion)-[:GENERATES]->(:Article)` — the article spun out of the thread. */
  async setGenerates(params: { id: string; articleId: string }): Promise<void> {
    const { nodeName, labelName } = this.descriptor.model;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id, articleId: params.articleId };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $id})-[:BELONGS_TO]->(company)
      MATCH (generated:Article {id: $articleId})-[:BELONGS_TO]->(company)
      MERGE (${nodeName})-[generates:GENERATES]->(generated)
      ON CREATE SET generates.createdAt = datetime()
      SET generates.updatedAt = datetime()
    `;
    await this.neo4j.writeOne(query);
  }

  /**
   * Invariant (spec §5.5): a discussion generates at most one article.
   * Company-joined — the id is not a user anchor, so the discussion has to be
   * matched through `company` for the answer to be about the caller's tenant.
   */
  async hasGenerated(params: { id: string }): Promise<boolean> {
    const { nodeName, labelName } = this.descriptor.model;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, id: params.id };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $id})-[:BELONGS_TO]->(company)
      RETURN EXISTS { MATCH (${nodeName})-[:GENERATES]->(:Article) } AS generated
    `;
    const [generated] = await this.neo4j.readScalars({
      query: query.query,
      queryParams: query.queryParams,
      map: (row) => row.generated === true,
    });
    return generated === true;
  }

  /** Mark one reply as the approved answer and clear the flag on every other reply of the thread. */
  async setApproved(params: { discussionId: string; replyId: string }): Promise<void> {
    const { nodeName, labelName } = this.descriptor.model;
    const query = this.neo4j.initQuery();
    query.queryParams = { ...query.queryParams, discussionId: params.discussionId, replyId: params.replyId };
    query.query += `
      MATCH (${nodeName}:${labelName} {id: $discussionId})-[:BELONGS_TO]->(company)
      MATCH (reply:DiscussionReply)-[inReplyTo:IN_REPLY_TO]->(${nodeName})
      SET inReplyTo.approvedReply = (reply.id = $replyId), inReplyTo.updatedAt = datetime()
    `;
    await this.neo4j.writeOne(query);
  }
}
