import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { preserveTranslations } from "../../../common/translation.merge";
import {
  AbstractService,
  AuditService,
  JsonApiDTOData,
  JsonApiService,
  JsonApiSingleDocument,
} from "@carlonicora/nestjs-neo4jsonapi";
import { DiscussionReply, DiscussionReplyDescriptor } from "../entities/discussion-reply";
import { DiscussionReplyRepository } from "../repositories/discussion-reply.repository";
import { DiscussionRepository } from "../../discussion/repositories/discussion.repository";
import { AccessCypher } from "../../../expertise/access/access.cypher";

/** A reply is only ever edited or deleted by the user who published it. */
const authoredByCurrentUser = (n: string): string =>
  `EXISTS { MATCH (${n})<-[:PUBLISHED]-(:User {id: $currentUserId}) }`;

/**
 * `approvedReply` is set only by `DiscussionService.approveReply` (the thread author or a community
 * manager). Dropped from a reply's own create/put, so a reply author can never approve themselves.
 */
function stripApprovedReply(data: JsonApiDTOData): void {
  const relationship = data.relationships?.discussion;
  if (!relationship) return;
  if (relationship.meta) delete relationship.meta.approvedReply;
  const item = relationship.data;
  if (item && !Array.isArray(item) && item.meta) delete item.meta.approvedReply;
}

@Injectable()
export class DiscussionReplyService extends AbstractService<
  DiscussionReply,
  typeof DiscussionReplyDescriptor.relationships
> {
  protected readonly descriptor = DiscussionReplyDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly discussionReplyRepository: DiscussionReplyRepository,
    clsService: ClsService,
    auditService: AuditService,
    private readonly discussionRepository: DiscussionRepository,
  ) {
    super(jsonApiService, discussionReplyRepository, clsService, DiscussionReplyDescriptor.model, auditService);
  }

  /**
   * Replying requires read access to the thread (spec §4.1). `author` is NOT injected
   * here — the descriptor declares it with `contextKey: "userId"`, so
   * `AbstractService.mapDTOToParams` reads it from CLS on every create.
   */
  async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const discussion = params.data.relationships?.discussion?.data as { id: string } | undefined;
    if (!discussion?.id) throw new BadRequestException("A reply belongs to one discussion");

    if (!(await this.discussionRepository.userCan({ id: discussion.id, predicate: AccessCypher.contentReadable })))
      throw new ForbiddenException();

    stripApprovedReply(params.data);
    return super.createFromDTO(params);
  }

  /**
   * A reply never changes thread: the target discussion must be the stored one, or the author could
   * move the reply into a thread they cannot read (or another company's).
   */
  async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    await this.assertAuthor({ id: params.data.id });
    const current = await this.discussionReplyRepository.findById({ id: params.data.id });

    const target = (params.data.relationships?.discussion?.data as { id: string } | undefined)?.id;
    if (!target || target !== current?.discussion?.id)
      throw new BadRequestException("A reply cannot change discussion");

    stripApprovedReply(params.data);
    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.putFromDTO(params);
  }

  /** PATCH mirrors PUT, except that the thread is checked only when the body carries `discussion`. */
  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    await this.assertAuthor({ id: params.data.id });
    const current = await this.discussionReplyRepository.findById({ id: params.data.id });

    if (params.data.relationships?.discussion !== undefined) {
      const target = (params.data.relationships?.discussion?.data as { id: string } | undefined)?.id;
      if (target !== current?.discussion?.id) throw new BadRequestException("A reply cannot change discussion");
    }

    stripApprovedReply(params.data);
    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.patchFromDTO(params);
  }

  async delete(params: { id: string }): Promise<void> {
    await this.assertAuthor(params);
    return super.delete(params);
  }

  private async assertAuthor(params: { id: string }): Promise<void> {
    if (!(await this.discussionReplyRepository.userCan({ id: params.id, predicate: authoredByCurrentUser })))
      throw new ForbiddenException();
  }
}
