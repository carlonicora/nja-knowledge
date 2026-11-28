import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  Type,
  UseGuards,
} from "@nestjs/common";
// `import type`: FastifyReply is an interface used in a decorated method
// signature. Under TS 6 with isolatedModules + emitDecoratorMetadata a value
// import is TS1272.
import type { FastifyReply } from "fastify";
import type { AuthenticatedRequest } from "@carlonicora/nestjs-neo4jsonapi";
import {
  Audit,
  AuditService,
  CacheInvalidate,
  CacheService,
  createCrudHandlers,
  createRelationshipHandlers,
  JwtAuthGuard,
  ValidateId,
} from "@carlonicora/nestjs-neo4jsonapi";
import { discussionMeta } from "../../discussion/entities/discussion.meta";

import { DiscussionReplyPostDTO } from "../dtos/discussion-reply.post.dto";
import { DiscussionReplyPutDTO } from "../dtos/discussion-reply.put.dto";
import { DiscussionReplyDescriptor } from "../entities/discussion-reply";
import { discussionReplyMeta } from "../entities/discussion-reply.meta";
import { DiscussionReplyService } from "../services/discussion-reply.service";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";

/** The handlers `buildDiscussionReplyController` puts on the controller: the type a caller of the built class sees. */
export interface DiscussionReplyControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, discussionReplyId: string): Promise<void>;
  create(reply: FastifyReply, body: DiscussionReplyPostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: DiscussionReplyPutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, discussionReplyId: string): Promise<void>;
  findByDiscussion(
    reply: FastifyReply,
    discussionId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
}

/** Handler name → route kind: which of the app's route decorators each handler receives. */
export const DISCUSSION_REPLY_ROUTE_KINDS: Record<keyof DiscussionReplyControllerHandlers, KnowledgeRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findByDiscussion: "list",
};

export function buildDiscussionReplyController(
  decorators?: KnowledgeControllerDecorators,
): Type<DiscussionReplyControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class DiscussionReplyController implements DiscussionReplyControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.discussionReplyService);
    private readonly relationships = createRelationshipHandlers(() => this.discussionReplyService);

    constructor(
      private readonly discussionReplyService: DiscussionReplyService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(discussionReplyMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    @Get(`${discussionReplyMeta.endpoint}/:discussionReplyId`)
    @Audit(discussionReplyMeta, "discussionReplyId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionReplyId") discussionReplyId: string,
    ) {
      return this.crud.findById(reply, discussionReplyId);
    }

    @Post(discussionReplyMeta.endpoint)
    @CacheInvalidate(discussionReplyMeta)
    async create(@Res() reply: FastifyReply, @Body() body: DiscussionReplyPostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${discussionReplyMeta.endpoint}/:discussionReplyId`)
    @ValidateId("discussionReplyId")
    @CacheInvalidate(discussionReplyMeta, "discussionReplyId")
    async update(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Body() body: DiscussionReplyPutDTO,
    ) {
      return this.crud.update(reply, body);
    }

    @Delete(`${discussionReplyMeta.endpoint}/:discussionReplyId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(discussionReplyMeta, "discussionReplyId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionReplyId") discussionReplyId: string,
    ) {
      return this.crud.delete(reply, discussionReplyId);
    }

    @Get(`${discussionMeta.endpoint}/:discussionId/${DiscussionReplyDescriptor.model.endpoint}`)
    async findByDiscussion(
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
        id: discussionId,
        query,
        search,
        fetchAll,
        sort,
      });
    }
  }

  decorateRoutes(DiscussionReplyController, DISCUSSION_REPLY_ROUTE_KINDS, decorators);
  return decorateClass(DiscussionReplyController, decorators?.controller ?? []);
}
