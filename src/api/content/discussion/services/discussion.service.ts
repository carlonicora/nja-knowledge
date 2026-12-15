import { InjectQueue } from "@nestjs/bullmq";
import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { ClsService } from "nestjs-cls";
import {
  AbstractService,
  AiStatus,
  AuditService,
  ChunkService,
  ChunkerService,
  JsonApiDTOData,
  JsonApiDTORelationshipItem,
  JsonApiService,
  WebSocketService,
  JsonApiSingleDocument,
} from "@carlonicora/nestjs-neo4jsonapi";
import { AiStatusSchema, ContentLanguage, ContentStatus, GraphCreationEvent } from "../../../../shared";
import { KNOWLEDGE_CHUNK_QUEUE_ID, KNOWLEDGE_JOB_NAMES } from "../../../../shared/knowledge.queues";
import { mergeTranslations, preserveTranslations } from "../../../common/translation.merge";
import { blockNoteToMarkdown } from "../../../common/blocknote.text";
import { nextStatus } from "../../../common/content.workflow";
import { Discussion, DiscussionDescriptor } from "../entities/discussion";
import { discussionMeta } from "../entities/discussion.meta";
import { DiscussionRepository } from "../repositories/discussion.repository";
import { articleMeta } from "../../article/entities/article.meta";
import { ArticleService } from "../../article/services/article.service";
import { communityOfExpertiseMeta } from "../../../expertise/community-of-expertise/entities/community-of-expertise.meta";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { AccessCypher } from "../../../expertise/access/access.cypher";
import { randomUUID } from "crypto";

@Injectable()
export class DiscussionService extends AbstractService<Discussion, typeof DiscussionDescriptor.relationships> {
  protected readonly descriptor = DiscussionDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly discussionRepository: DiscussionRepository,
    clsService: ClsService,
    auditService: AuditService,
    private readonly chunkService: ChunkService,
    private readonly chunkerService: ChunkerService,
    private readonly webSocketService: WebSocketService,
    private readonly articleService: ArticleService,
    @InjectQueue(KNOWLEDGE_CHUNK_QUEUE_ID) private readonly chunkQueue: Queue,
  ) {
    super(jsonApiService, discussionRepository, clsService, DiscussionDescriptor.model, auditService);
  }

  /**
   * Spec §5.2: creation forces `status = cluster` and `aiStatus = pending`, defaults
   * the language to the caller's, and requires the author to belong to the chosen
   * community of expertise. `author` is NOT injected here — the descriptor declares
   * it with `contextKey: "userId"`, so `AbstractService.mapDTOToParams` reads it from
   * CLS on every create.
   */
  async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const communityOfExpertiseId = params.data.relationships?.communityofexpertise?.data as { id: string } | undefined;
    if (!communityOfExpertiseId?.id) throw new BadRequestException("Content lives in one community of expertise");
    if (!(await this.discussionRepository.userIsInCommunity({ communityOfExpertiseId: communityOfExpertiseId.id })))
      throw new ForbiddenException();
    await this.assertTaxonomiesInCompany(params.data);

    params.data.attributes = {
      ...(params.data.attributes ?? {}),
      status: ContentStatus.cluster,
      aiStatus: AiStatus.Pending,
      language: params.data.attributes?.language ?? this.clsService.get("language") ?? ContentLanguage.en,
    };

    const created = await super.createFromDTO(params);
    await this.queueForProcessing({ id: params.data.id });
    return created;
  }

  /**
   * Status never moves through PUT — only propose/approve/reject touch it — so the
   * stored `status`/`aiStatus` are written back onto the DTO before the full
   * replacement (dropping the keys would make `mapDTOToParams` null them).
   */
  async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    await this.assertEditable({ id: params.data.id });
    const before = await this.discussionRepository.findById({ id: params.data.id });
    await this.assertCommunityChangeAllowed(params.data, before);
    await this.assertTaxonomiesInCompany(params.data);

    params.data.attributes = {
      ...preserveTranslations(params.data.attributes, before),
      status: before?.status ?? ContentStatus.cluster,
      aiStatus: before?.aiStatus ?? null,
    };

    const updated = await super.putFromDTO(params);

    const userId = this.clsService.get("userId");
    if (userId) await this.discussionRepository.addEditor({ id: params.data.id, userId });

    if (before?.content !== params.data.attributes.content) await this.queueForProcessing({ id: params.data.id });

    return updated;
  }

  /**
   * PATCH mirrors PUT: the same edit, community and taxonomy checks, the stored translations carried
   * over, and `status`/`aiStatus` dropped from the body (they move only through propose/approve/reject).
   * Processing is re-queued only when the body carries a changed `content`.
   */
  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    await this.assertEditable({ id: params.data.id });
    const before = await this.discussionRepository.findById({ id: params.data.id });
    await this.assertCommunityChangeAllowed(params.data, before);
    await this.assertTaxonomiesInCompany(params.data);

    params.data.attributes = preserveTranslations(params.data.attributes, before);
    delete params.data.attributes.status;
    delete params.data.attributes.aiStatus;

    const updated = await super.patchFromDTO(params);

    const userId = this.clsService.get("userId");
    if (userId) await this.discussionRepository.addEditor({ id: params.data.id, userId });

    const attributes = params.data.attributes ?? {};
    if ("content" in attributes && attributes.content !== before?.content)
      await this.queueForProcessing({ id: params.data.id });

    return updated;
  }

  async delete(params: { id: string }): Promise<void> {
    await this.assertEditable(params);
    return super.delete(params);
  }

  async propose(params: { id: string }): Promise<JsonApiSingleDocument> {
    await this.assertEditable(params);
    const current = await this.discussionRepository.findById({ id: params.id });
    await this.discussionRepository.updateStatus({ id: params.id, status: nextStatus("propose", current.status) });
    return this.findById({ id: params.id });
  }

  async approve(params: { id: string }): Promise<JsonApiSingleDocument> {
    await this.assertGlobalManager();
    const current = await this.discussionRepository.findById({ id: params.id });
    await this.discussionRepository.updateStatus({ id: params.id, status: nextStatus("approve", current.status) });
    return this.findById({ id: params.id });
  }

  async reject(params: { id: string }): Promise<JsonApiSingleDocument> {
    await this.assertGlobalManager();
    const current = await this.discussionRepository.findById({ id: params.id });
    await this.discussionRepository.updateStatus({ id: params.id, status: nextStatus("reject", current.status) });
    return this.findById({ id: params.id });
  }

  async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<JsonApiSingleDocument> {
    await this.assertEditable({ id: params.id });
    const current = await this.discussionRepository.findById({ id: params.id });
    await this.discussionRepository.patchTranslations({
      id: params.id,
      ...mergeTranslations(current, params.language, params.fields),
    });
    return this.findById({ id: params.id });
  }

  async updateAiStatus(params: { id: string; aiStatus: AiStatus }): Promise<void> {
    await this.discussionRepository.updateAiStatus({ id: params.id, aiStatus: params.aiStatus });
    const event: GraphCreationEvent = {
      type: "discussion",
      id: params.id,
      aiStatus: AiStatusSchema.parse(params.aiStatus),
    };
    // The status event goes to the caller's own company only, never to every connected tenant.
    const companyId = this.clsService.get("companyId");
    if (companyId) await this.webSocketService.sendMessageToCompany(companyId, "graph_creation", event);
  }

  /**
   * The summarise worker's run writes. Each is one token-checked write (`runToken` from the job,
   * claimed by the library before the job was added) and returns false when the run was
   * superseded, in which case nothing was written and no event is sent. A written status sends
   * the same `graph_creation` event to the CLS company as `updateAiStatus`, without waiting for
   * it, so a failed push never changes the status the worker goes on to record.
   */
  async startProcessingRun(params: { id: string; runToken: string }): Promise<boolean> {
    const written = await this.discussionRepository.updateAiStatusForRun({
      id: params.id,
      runToken: params.runToken,
      aiStatus: AiStatus.Summarising,
      markStarted: true,
    });
    if (written) this.emitProcessingStatus({ id: params.id, aiStatus: AiStatus.Summarising });
    return written;
  }

  /** Stores the summariser's abstract and tl;dr and moves aiStatus to Completed, for the run only. */
  async completeProcessingRun(params: {
    id: string;
    runToken: string;
    abstract: string;
    tldr: string;
  }): Promise<boolean> {
    const written = await this.discussionRepository.completeRun({
      id: params.id,
      runToken: params.runToken,
      abstract: params.abstract,
      tldr: params.tldr,
      aiStatus: AiStatus.Completed,
    });
    if (written) this.emitProcessingStatus({ id: params.id, aiStatus: AiStatus.Completed });
    return written;
  }

  /** Moves aiStatus to Failed, for the run only. */
  async failProcessingRun(params: { id: string; runToken: string }): Promise<boolean> {
    const written = await this.discussionRepository.updateAiStatusForRun({
      id: params.id,
      runToken: params.runToken,
      aiStatus: AiStatus.Failed,
    });
    if (written) this.emitProcessingStatus({ id: params.id, aiStatus: AiStatus.Failed });
    return written;
  }

  private emitProcessingStatus(params: { id: string; aiStatus: AiStatus }): void {
    const event: GraphCreationEvent = {
      type: "discussion",
      id: params.id,
      aiStatus: AiStatusSchema.parse(params.aiStatus),
    };
    const companyId = this.clsService.get("companyId");
    if (companyId) void this.webSocketService.sendMessageToCompany(companyId, "graph_creation", event);
  }

  /** Re-chunk the BlockNote body and hand every chunk to the chunk queue (spec §7). */
  async queueForProcessing(params: { id: string }): Promise<void> {
    const discussion = await this.discussionRepository.findById({ id: params.id });
    const markdown = blockNoteToMarkdown(discussion?.content);
    if (!markdown) return;

    await this.updateAiStatus({ id: params.id, aiStatus: AiStatus.InProgress });
    await this.chunkService.deleteChunks({ id: params.id, nodeType: discussionMeta.labelName });

    const data = await this.chunkerService.generateContentStructureFromMarkdown({
      content: markdown,
      title: discussion.name,
    });

    const chunks = await this.chunkService.createChunks({
      id: params.id,
      nodeType: discussionMeta.labelName,
      data,
    });

    for (const chunk of chunks) {
      await this.chunkQueue.add(KNOWLEDGE_JOB_NAMES.process.chunk, {
        chunkId: chunk.id,
        contentId: params.id,
        contentType: discussionMeta.labelName,
        companyId: this.clsService.get("companyId"),
        userId: this.clsService.get("userId"),
        language: discussion.language,
      });
    }
  }

  /**
   * Spec §5.2: the discussion author or a manager of its community of expertise marks
   * one reply as the answer; every other reply of the thread is cleared.
   */
  async approveReply(params: { id: string; replyId: string }): Promise<JsonApiSingleDocument> {
    const canApprove = await this.discussionRepository.userCan({
      id: params.id,
      predicate: (n: string) => `(
        EXISTS { MATCH (${n})<-[:PUBLISHED]-(:User {id: $currentUserId}) }
        OR EXISTS { MATCH (${n})-[:CONTAINED_IN]->(${n}_coe:CommunityOfExpertise) WHERE ${AccessCypher.communityManaged(`${n}_coe`)} }
      )`,
    });
    if (!canApprove) throw new ForbiddenException();

    await this.discussionRepository.setApproved({ discussionId: params.id, replyId: params.replyId });
    return this.findById({ id: params.id });
  }

  /**
   * Spec §5.2 / §5.5: spin the thread out into an Article in the same community of
   * expertise, with the same taxonomies, then record `GENERATES`. At most once.
   */
  async generateArticle(params: { id: string }): Promise<JsonApiSingleDocument> {
    await this.assertEditable(params);
    if (await this.discussionRepository.hasGenerated({ id: params.id }))
      throw new BadRequestException("This discussion has already generated an article");

    const discussion = await this.discussionRepository.findById({ id: params.id });
    const articleId = randomUUID();

    const article = await this.articleService.createFromDTO({
      data: {
        id: articleId,
        type: articleMeta.type,
        attributes: {
          name: discussion.name,
          content: discussion.content,
          language: discussion.language,
        },
        relationships: {
          communityofexpertise: {
            data: { id: discussion.communityOfExpertise?.id, type: communityOfExpertiseMeta.type },
          },
          taxonomies: {
            data: (discussion.taxonomy ?? []).map((taxonomy) => ({ id: taxonomy.id, type: taxonomyMeta.type })),
          },
        },
      },
    });

    await this.discussionRepository.setGenerates({ id: params.id, articleId });
    return article;
  }

  /**
   * Editing the relationships of a piece of content is editing the content
   * (spec §4.1), so the relationship endpoints carry the same guard as PUT
   * and DELETE — otherwise a reader could retag or reassign it.
   */
  async addToRelationshipFromDTO(params: {
    id: string;
    relationship: keyof typeof DiscussionDescriptor.relationships & string;
    data: JsonApiDTORelationshipItem | JsonApiDTORelationshipItem[];
  }): Promise<JsonApiSingleDocument> {
    await this.assertEditable({ id: params.id });
    return super.addToRelationshipFromDTO(params);
  }

  async removeFromRelationshipFromDTO(params: {
    id: string;
    relationship: keyof typeof DiscussionDescriptor.relationships & string;
    data: { id: string; type: string }[];
  }): Promise<JsonApiSingleDocument> {
    await this.assertEditable({ id: params.id });
    return super.removeFromRelationshipFromDTO(params);
  }

  /**
   * Moving content into another community of expertise is creating it there: the caller must belong
   * to the target community, exactly as on create. An unchanged community needs no new check.
   */
  private async assertCommunityChangeAllowed(data: JsonApiDTOData, before: Discussion | null): Promise<void> {
    const target = (data.relationships?.communityofexpertise?.data as { id: string } | undefined)?.id;
    if (!target || target === before?.communityOfExpertise?.id) return;
    if (!(await this.discussionRepository.userIsInCommunity({ communityOfExpertiseId: target })))
      throw new ForbiddenException();
  }

  /** The generic create/put link taxonomy ids without a company check, so another company's taxonomy is refused here. */
  private async assertTaxonomiesInCompany(data: JsonApiDTOData): Promise<void> {
    const taxonomies = data.relationships?.taxonomies?.data;
    const ids = (Array.isArray(taxonomies) ? taxonomies : taxonomies ? [taxonomies] : []).map((item) => item.id);
    if (!(await this.discussionRepository.taxonomiesInCompany({ ids }))) throw new ForbiddenException();
  }

  private async assertEditable(params: { id: string }): Promise<void> {
    if (!(await this.discussionRepository.userCan({ id: params.id, predicate: AccessCypher.contentEditable })))
      throw new ForbiddenException();
  }

  private async assertGlobalManager(): Promise<void> {
    if (!(await this.discussionRepository.isGlobalManager())) throw new ForbiddenException();
  }
}
