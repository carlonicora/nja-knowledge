import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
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
import { communityOfExpertiseMeta } from "../../../expertise/community-of-expertise/entities/community-of-expertise.meta";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { articleMeta } from "../../article/entities/article.meta";
import { userMeta } from "@carlonicora/nestjs-neo4jsonapi";

import { DiscussionPostDTO } from "../dtos/discussion.post.dto";
import { DiscussionPutDTO } from "../dtos/discussion.put.dto";
import {
  DiscussionTaxonomiesAddDTO,
  DiscussionTaxonomiesAddSingleDTO,
  DiscussionTaxonomiesRemoveDTO,
} from "../dtos/discussion.relationship.dto";
import { DiscussionDescriptor } from "../entities/discussion";
import { discussionMeta } from "../entities/discussion.meta";
import { DiscussionService } from "../services/discussion.service";
import { TranslationPatchDTO } from "../../../common/translation-patch.dto";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";

/** The handlers `buildDiscussionController` puts on the controller: the type a caller of the built class sees. */
export interface DiscussionControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, discussionId: string): Promise<void>;
  create(reply: FastifyReply, body: DiscussionPostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: DiscussionPutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, discussionId: string): Promise<void>;
  findByCommunityOfExpertise(
    reply: FastifyReply,
    communityOfExpertiseId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByTaxonomy(
    reply: FastifyReply,
    taxonomyId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByArticle(
    reply: FastifyReply,
    articleId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByAuthor(
    reply: FastifyReply,
    userId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  propose(request: AuthenticatedRequest, reply: FastifyReply, discussionId: string): Promise<void>;
  approve(request: AuthenticatedRequest, reply: FastifyReply, discussionId: string): Promise<void>;
  reject(request: AuthenticatedRequest, reply: FastifyReply, discussionId: string): Promise<void>;
  patchTranslations(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    discussionId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
  approveReply(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    discussionId: string,
    replyId: string,
  ): Promise<void>;
  generateArticle(request: AuthenticatedRequest, reply: FastifyReply, discussionId: string): Promise<void>;
  addTaxonomies(reply: FastifyReply, discussionId: string, body: DiscussionTaxonomiesAddDTO): Promise<void>;
  removeTaxonomies(reply: FastifyReply, discussionId: string, body: DiscussionTaxonomiesRemoveDTO): Promise<void>;
  addTaxonomy(
    reply: FastifyReply,
    discussionId: string,
    taxonomyId: string,
    body: DiscussionTaxonomiesAddSingleDTO,
  ): Promise<void>;
  removeTaxonomy(reply: FastifyReply, discussionId: string, taxonomyId: string): Promise<void>;
}

/** Handler name → route kind: which of the app's route decorators each handler receives. */
export const DISCUSSION_ROUTE_KINDS: Record<keyof DiscussionControllerHandlers, KnowledgeRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findByCommunityOfExpertise: "list",
  findByTaxonomy: "list",
  findByArticle: "list",
  findByAuthor: "list",
  propose: "update",
  approve: "update",
  reject: "update",
  patchTranslations: "update",
  approveReply: "update",
  generateArticle: "update",
  addTaxonomies: "update",
  removeTaxonomies: "update",
  addTaxonomy: "update",
  removeTaxonomy: "update",
};

export function buildDiscussionController(
  decorators?: KnowledgeControllerDecorators,
): Type<DiscussionControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class DiscussionController implements DiscussionControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.discussionService);
    private readonly relationships = createRelationshipHandlers(() => this.discussionService);

    constructor(
      private readonly discussionService: DiscussionService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(discussionMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    @Get(`${discussionMeta.endpoint}/:discussionId`)
    @Audit(discussionMeta, "discussionId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
    ) {
      return this.crud.findById(reply, discussionId);
    }

    @Post(discussionMeta.endpoint)
    @CacheInvalidate(discussionMeta)
    async create(@Res() reply: FastifyReply, @Body() body: DiscussionPostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${discussionMeta.endpoint}/:discussionId`)
    @ValidateId("discussionId")
    @CacheInvalidate(discussionMeta, "discussionId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: DiscussionPutDTO) {
      return this.crud.update(reply, body);
    }

    @Delete(`${discussionMeta.endpoint}/:discussionId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(discussionMeta, "discussionId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
    ) {
      return this.crud.delete(reply, discussionId);
    }

    @Get(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${DiscussionDescriptor.model.endpoint}`)
    async findByCommunityOfExpertise(
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DiscussionDescriptor.relationshipKeys.communityOfExpertise,
        id: communityOfExpertiseId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId/${DiscussionDescriptor.model.endpoint}`)
    async findByTaxonomy(
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DiscussionDescriptor.relationshipKeys.taxonomy,
        id: taxonomyId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(`${articleMeta.endpoint}/:articleId/${DiscussionDescriptor.model.endpoint}`)
    async findByArticle(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DiscussionDescriptor.relationshipKeys.article,
        id: articleId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: `users/:userId/discussions`. The generator skips `contextKey` relationships,
    // so the author route is declared by hand.
    @Get(`${userMeta.endpoint}/:userId/${DiscussionDescriptor.model.endpoint}`)
    async findByAuthor(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DiscussionDescriptor.relationshipKeys.author,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4 / spec §5.2 — editorial status transitions.
    @Post(`${discussionMeta.endpoint}/:discussionId/${KNOWLEDGE_ENDPOINT_SEGMENTS.propose}`)
    @CacheInvalidate(discussionMeta, "discussionId")
    async propose(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
    ) {
      const response = await this.discussionService.propose({ id: discussionId });
      reply.send(response);
    }

    @Post(`${discussionMeta.endpoint}/:discussionId/${KNOWLEDGE_ENDPOINT_SEGMENTS.approve}`)
    @CacheInvalidate(discussionMeta, "discussionId")
    async approve(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
    ) {
      const response = await this.discussionService.approve({ id: discussionId });
      reply.send(response);
    }

    @Post(`${discussionMeta.endpoint}/:discussionId/${KNOWLEDGE_ENDPOINT_SEGMENTS.reject}`)
    @CacheInvalidate(discussionMeta, "discussionId")
    async reject(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
    ) {
      const response = await this.discussionService.reject({ id: discussionId });
      reply.send(response);
    }

    // C4 / spec §6 — merge one language into the stored translation maps.
    @Patch(`${discussionMeta.endpoint}/:discussionId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(discussionMeta, "discussionId")
    async patchTranslations(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.discussionService.patchTranslations({
        id: discussionId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }

    // C4 / spec §5.2 — the discussion author or a CoE manager marks the answer.
    @Patch(
      `${discussionMeta.endpoint}/:discussionId/${KNOWLEDGE_ENDPOINT_SEGMENTS.replies}/:replyId/${KNOWLEDGE_ENDPOINT_SEGMENTS.approve}`,
    )
    @CacheInvalidate(discussionMeta, "discussionId")
    async approveReply(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Param("replyId") replyId: string,
    ) {
      const response = await this.discussionService.approveReply({ id: discussionId, replyId });
      reply.send(response);
    }

    // C4 / spec §5.2 — spin the thread out into an Article. Returns the article.
    @Post(`${discussionMeta.endpoint}/:discussionId/${articleMeta.endpoint}`)
    @CacheInvalidate(discussionMeta, "discussionId")
    async generateArticle(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
    ) {
      const response = await this.discussionService.generateArticle({ id: discussionId });
      reply.send(response);
    }

    // Batch add taxonomies
    @Post(`${discussionMeta.endpoint}/:discussionId/${taxonomyMeta.endpoint}`)
    async addTaxonomies(
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Body() body: DiscussionTaxonomiesAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        discussionId,
        DiscussionDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Batch remove taxonomies
    @Delete(`${discussionMeta.endpoint}/:discussionId/${taxonomyMeta.endpoint}`)
    async removeTaxonomies(
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Body() body: DiscussionTaxonomiesRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        discussionId,
        DiscussionDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Single add taxonomy
    @Post(`${discussionMeta.endpoint}/:discussionId/${taxonomyMeta.endpoint}/:taxonomyId`)
    async addTaxonomy(
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Param("taxonomyId") taxonomyId: string,
      @Body() _body: DiscussionTaxonomiesAddSingleDTO,
    ) {
      const response = await this.discussionService.addToRelationshipFromDTO({
        id: discussionId,
        relationship: DiscussionDescriptor.relationshipKeys.taxonomy,
        data: { id: taxonomyId, type: taxonomyMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove taxonomy
    @Delete(`${discussionMeta.endpoint}/:discussionId/${taxonomyMeta.endpoint}/:taxonomyId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeTaxonomy(
      @Res() reply: FastifyReply,
      @Param("discussionId") discussionId: string,
      @Param("taxonomyId") taxonomyId: string,
    ) {
      await this.discussionService.removeFromRelationshipFromDTO({
        id: discussionId,
        relationship: DiscussionDescriptor.relationshipKeys.taxonomy,
        data: [{ id: taxonomyId, type: taxonomyMeta.endpoint }],
      });
      reply.send();
    }
  }

  decorateRoutes(DiscussionController, DISCUSSION_ROUTE_KINDS, decorators);
  return decorateClass(DiscussionController, decorators?.controller ?? []);
}
