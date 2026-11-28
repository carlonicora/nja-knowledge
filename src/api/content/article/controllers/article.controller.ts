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
import { userMeta } from "@carlonicora/nestjs-neo4jsonapi";

import { ArticlePostDTO } from "../dtos/article.post.dto";
import { ArticlePutDTO } from "../dtos/article.put.dto";
import {
  ArticleTaxonomiesAddDTO,
  ArticleTaxonomiesAddSingleDTO,
  ArticleTaxonomiesRemoveDTO,
  ArticleEditorsAddDTO,
  ArticleEditorsAddSingleDTO,
  ArticleEditorsRemoveDTO,
} from "../dtos/article.relationship.dto";
import { ArticleDescriptor } from "../entities/article";
import { articleMeta } from "../entities/article.meta";
import { ArticleService } from "../services/article.service";
import { TranslationPatchDTO } from "../../../common/translation-patch.dto";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";

/** The handlers `buildArticleController` puts on the controller: the type a caller of the built class sees. */
export interface ArticleControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, articleId: string): Promise<void>;
  create(reply: FastifyReply, body: ArticlePostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: ArticlePutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, articleId: string): Promise<void>;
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
  findByEditor(
    reply: FastifyReply,
    editorId: string,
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
  propose(request: AuthenticatedRequest, reply: FastifyReply, articleId: string): Promise<void>;
  approve(request: AuthenticatedRequest, reply: FastifyReply, articleId: string): Promise<void>;
  reject(request: AuthenticatedRequest, reply: FastifyReply, articleId: string): Promise<void>;
  patchTranslations(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    articleId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
  addTaxonomies(reply: FastifyReply, articleId: string, body: ArticleTaxonomiesAddDTO): Promise<void>;
  removeTaxonomies(reply: FastifyReply, articleId: string, body: ArticleTaxonomiesRemoveDTO): Promise<void>;
  addTaxonomy(
    reply: FastifyReply,
    articleId: string,
    taxonomyId: string,
    body: ArticleTaxonomiesAddSingleDTO,
  ): Promise<void>;
  removeTaxonomy(reply: FastifyReply, articleId: string, taxonomyId: string): Promise<void>;
  addEditors(reply: FastifyReply, articleId: string, body: ArticleEditorsAddDTO): Promise<void>;
  removeEditors(reply: FastifyReply, articleId: string, body: ArticleEditorsRemoveDTO): Promise<void>;
  addEditor(reply: FastifyReply, articleId: string, editorId: string, body: ArticleEditorsAddSingleDTO): Promise<void>;
  removeEditor(reply: FastifyReply, articleId: string, editorId: string): Promise<void>;
}

/** Handler name → route kind: which of the app's route decorators each handler receives. */
export const ARTICLE_ROUTE_KINDS: Record<keyof ArticleControllerHandlers, KnowledgeRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findByCommunityOfExpertise: "list",
  findByTaxonomy: "list",
  findByEditor: "list",
  findByAuthor: "list",
  propose: "update",
  approve: "update",
  reject: "update",
  patchTranslations: "update",
  addTaxonomies: "update",
  removeTaxonomies: "update",
  addTaxonomy: "update",
  removeTaxonomy: "update",
  addEditors: "update",
  removeEditors: "update",
  addEditor: "update",
  removeEditor: "update",
};

export function buildArticleController(decorators?: KnowledgeControllerDecorators): Type<ArticleControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class ArticleController implements ArticleControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.articleService);
    private readonly relationships = createRelationshipHandlers(() => this.articleService);

    constructor(
      private readonly articleService: ArticleService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(articleMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    @Get(`${articleMeta.endpoint}/:articleId`)
    @Audit(articleMeta, "articleId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
    ) {
      return this.crud.findById(reply, articleId);
    }

    @Post(articleMeta.endpoint)
    @CacheInvalidate(articleMeta)
    async create(@Res() reply: FastifyReply, @Body() body: ArticlePostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${articleMeta.endpoint}/:articleId`)
    @ValidateId("articleId")
    @CacheInvalidate(articleMeta, "articleId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: ArticlePutDTO) {
      return this.crud.update(reply, body);
    }

    @Delete(`${articleMeta.endpoint}/:articleId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(articleMeta, "articleId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
    ) {
      return this.crud.delete(reply, articleId);
    }

    @Get(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${ArticleDescriptor.model.endpoint}`)
    async findByCommunityOfExpertise(
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ArticleDescriptor.relationshipKeys.communityOfExpertise,
        id: communityOfExpertiseId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId/${ArticleDescriptor.model.endpoint}`)
    async findByTaxonomy(
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ArticleDescriptor.relationshipKeys.taxonomy,
        id: taxonomyId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: `users/:userId/edited-articles` (the generator emitted the alias-meta path
    // `editor/:editorId/articles`, which is not a route this API exposes).
    @Get(`${userMeta.endpoint}/:userId/edited-${ArticleDescriptor.model.endpoint}`)
    async findByEditor(
      @Res() reply: FastifyReply,
      @Param("userId") editorId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ArticleDescriptor.relationshipKeys.editor,
        id: editorId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: `users/:userId/articles`. The generator skips `contextKey` relationships,
    // so the author route is declared by hand.
    @Get(`${userMeta.endpoint}/:userId/${ArticleDescriptor.model.endpoint}`)
    async findByAuthor(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ArticleDescriptor.relationshipKeys.author,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4 / spec §5.2 — editorial status transitions.
    @Post(`${articleMeta.endpoint}/:articleId/${KNOWLEDGE_ENDPOINT_SEGMENTS.propose}`)
    @CacheInvalidate(articleMeta, "articleId")
    async propose(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
    ) {
      const response = await this.articleService.propose({ id: articleId });
      reply.send(response);
    }

    @Post(`${articleMeta.endpoint}/:articleId/${KNOWLEDGE_ENDPOINT_SEGMENTS.approve}`)
    @CacheInvalidate(articleMeta, "articleId")
    async approve(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
    ) {
      const response = await this.articleService.approve({ id: articleId });
      reply.send(response);
    }

    @Post(`${articleMeta.endpoint}/:articleId/${KNOWLEDGE_ENDPOINT_SEGMENTS.reject}`)
    @CacheInvalidate(articleMeta, "articleId")
    async reject(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
    ) {
      const response = await this.articleService.reject({ id: articleId });
      reply.send(response);
    }

    // C4 / spec §6 — merge one language into the stored translation maps.
    @Patch(`${articleMeta.endpoint}/:articleId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(articleMeta, "articleId")
    async patchTranslations(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.articleService.patchTranslations({
        id: articleId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }

    // Batch add taxonomies
    @Post(`${articleMeta.endpoint}/:articleId/${taxonomyMeta.endpoint}`)
    async addTaxonomies(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Body() body: ArticleTaxonomiesAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        articleId,
        ArticleDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Batch remove taxonomies
    @Delete(`${articleMeta.endpoint}/:articleId/${taxonomyMeta.endpoint}`)
    async removeTaxonomies(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Body() body: ArticleTaxonomiesRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        articleId,
        ArticleDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Single add taxonomy
    @Post(`${articleMeta.endpoint}/:articleId/${taxonomyMeta.endpoint}/:taxonomyId`)
    async addTaxonomy(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Param("taxonomyId") taxonomyId: string,
      @Body() _body: ArticleTaxonomiesAddSingleDTO,
    ) {
      const response = await this.articleService.addToRelationshipFromDTO({
        id: articleId,
        relationship: ArticleDescriptor.relationshipKeys.taxonomy,
        data: { id: taxonomyId, type: taxonomyMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove taxonomy
    @Delete(`${articleMeta.endpoint}/:articleId/${taxonomyMeta.endpoint}/:taxonomyId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeTaxonomy(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Param("taxonomyId") taxonomyId: string,
    ) {
      await this.articleService.removeFromRelationshipFromDTO({
        id: articleId,
        relationship: ArticleDescriptor.relationshipKeys.taxonomy,
        data: [{ id: taxonomyId, type: taxonomyMeta.endpoint }],
      });
      reply.send();
    }

    // Batch add editors
    @Post(`${articleMeta.endpoint}/:articleId/${userMeta.endpoint}`)
    async addEditors(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Body() body: ArticleEditorsAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        articleId,
        ArticleDescriptor.relationshipKeys.editor,
        body.data,
      );
    }

    // Batch remove editors
    @Delete(`${articleMeta.endpoint}/:articleId/${userMeta.endpoint}`)
    async removeEditors(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Body() body: ArticleEditorsRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        articleId,
        ArticleDescriptor.relationshipKeys.editor,
        body.data,
      );
    }

    // Single add editor
    @Post(`${articleMeta.endpoint}/:articleId/${userMeta.endpoint}/:editorId`)
    async addEditor(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Param("editorId") editorId: string,
      @Body() _body: ArticleEditorsAddSingleDTO,
    ) {
      const response = await this.articleService.addToRelationshipFromDTO({
        id: articleId,
        relationship: ArticleDescriptor.relationshipKeys.editor,
        data: { id: editorId, type: userMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove editor
    @Delete(`${articleMeta.endpoint}/:articleId/${userMeta.endpoint}/:editorId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeEditor(
      @Res() reply: FastifyReply,
      @Param("articleId") articleId: string,
      @Param("editorId") editorId: string,
    ) {
      await this.articleService.removeFromRelationshipFromDTO({
        id: articleId,
        relationship: ArticleDescriptor.relationshipKeys.editor,
        data: [{ id: editorId, type: userMeta.endpoint }],
      });
      reply.send();
    }
  }

  decorateRoutes(ArticleController, ARTICLE_ROUTE_KINDS, decorators);
  return decorateClass(ArticleController, decorators?.controller ?? []);
}
