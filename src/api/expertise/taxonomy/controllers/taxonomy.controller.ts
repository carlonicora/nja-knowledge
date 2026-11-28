import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import type { Type } from "@nestjs/common";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";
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
import { communityOfExpertiseMeta } from "../../community-of-expertise/entities/community-of-expertise.meta";

import { TranslationPatchDTO } from "../../../common/translation-patch.dto";

import { TaxonomyPostDTO } from "../dtos/taxonomy.post.dto";
import { TaxonomyPutDTO } from "../dtos/taxonomy.put.dto";
import { TaxonomyDescriptor } from "../entities/taxonomy";
import { taxonomyMeta } from "../entities/taxonomy.meta";
import { TaxonomyService } from "../services/taxonomy.service";

/** The handlers `buildTaxonomyController` puts on the controller: the type a caller of the built class sees. */
export interface TaxonomyControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, taxonomyId: string): Promise<void>;
  create(reply: FastifyReply, body: TaxonomyPostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: TaxonomyPutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, taxonomyId: string): Promise<void>;
  findByParent(
    reply: FastifyReply,
    taxonomyId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByCommunityOfExpertise(
    reply: FastifyReply,
    communityOfExpertiseId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  patchTranslations(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    taxonomyId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
}

/** Route kind of every handler, by the package's route-kind rule. */
export const TAXONOMY_ROUTE_KINDS: Record<keyof TaxonomyControllerHandlers, KnowledgeRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findByParent: "list",
  findByCommunityOfExpertise: "list",
  patchTranslations: "update",
};

export function buildTaxonomyController(decorators?: KnowledgeControllerDecorators): Type<TaxonomyControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class TaxonomyController implements TaxonomyControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.taxonomyService);
    private readonly relationships = createRelationshipHandlers(() => this.taxonomyService);

    constructor(
      private readonly taxonomyService: TaxonomyService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(taxonomyMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId`)
    @Audit(taxonomyMeta, "taxonomyId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
    ) {
      return this.crud.findById(reply, taxonomyId);
    }

    @Post(taxonomyMeta.endpoint)
    @CacheInvalidate(taxonomyMeta)
    async create(@Res() reply: FastifyReply, @Body() body: TaxonomyPostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${taxonomyMeta.endpoint}/:taxonomyId`)
    @ValidateId("taxonomyId")
    @CacheInvalidate(taxonomyMeta, "taxonomyId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: TaxonomyPutDTO) {
      return this.crud.update(reply, body);
    }

    @Delete(`${taxonomyMeta.endpoint}/:taxonomyId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(taxonomyMeta, "taxonomyId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
    ) {
      return this.crud.delete(reply, taxonomyId);
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId/${TaxonomyDescriptor.model.endpoint}`)
    async findByParent(
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: TaxonomyDescriptor.relationshipKeys.parent,
        id: taxonomyId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${TaxonomyDescriptor.model.endpoint}`)
    async findByCommunityOfExpertise(
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
        id: communityOfExpertiseId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: PATCH taxonomies/:taxonomyId/translations
    @Patch(`${taxonomyMeta.endpoint}/:taxonomyId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(taxonomyMeta, "taxonomyId")
    async patchTranslations(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.taxonomyService.patchTranslations({
        id: taxonomyId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }
  }

  decorateRoutes(TaxonomyController, TAXONOMY_ROUTE_KINDS, decorators);
  return decorateClass(TaxonomyController, decorators?.controller ?? []);
}
