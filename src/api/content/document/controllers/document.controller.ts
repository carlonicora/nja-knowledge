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

import { DocumentPostDTO } from "../dtos/document.post.dto";
import { DocumentPutDTO } from "../dtos/document.put.dto";
import {
  DocumentTaxonomiesAddDTO,
  DocumentTaxonomiesAddSingleDTO,
  DocumentTaxonomiesRemoveDTO,
  DocumentEditorsAddDTO,
  DocumentEditorsAddSingleDTO,
  DocumentEditorsRemoveDTO,
} from "../dtos/document.relationship.dto";
import { DocumentDescriptor } from "../entities/document";
import { documentMeta } from "../entities/document.meta";
import { DocumentService } from "../services/document.service";
import { TranslationPatchDTO } from "../../../common/translation-patch.dto";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";

/** The handlers `buildDocumentController` puts on the controller: the type a caller of the built class sees. */
export interface DocumentControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, documentId: string): Promise<void>;
  create(reply: FastifyReply, body: DocumentPostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: DocumentPutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, documentId: string): Promise<void>;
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
  propose(request: AuthenticatedRequest, reply: FastifyReply, documentId: string): Promise<void>;
  approve(request: AuthenticatedRequest, reply: FastifyReply, documentId: string): Promise<void>;
  reject(request: AuthenticatedRequest, reply: FastifyReply, documentId: string): Promise<void>;
  patchTranslations(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    documentId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
  addTaxonomies(reply: FastifyReply, documentId: string, body: DocumentTaxonomiesAddDTO): Promise<void>;
  removeTaxonomies(reply: FastifyReply, documentId: string, body: DocumentTaxonomiesRemoveDTO): Promise<void>;
  addTaxonomy(
    reply: FastifyReply,
    documentId: string,
    taxonomyId: string,
    body: DocumentTaxonomiesAddSingleDTO,
  ): Promise<void>;
  removeTaxonomy(reply: FastifyReply, documentId: string, taxonomyId: string): Promise<void>;
  addEditors(reply: FastifyReply, documentId: string, body: DocumentEditorsAddDTO): Promise<void>;
  removeEditors(reply: FastifyReply, documentId: string, body: DocumentEditorsRemoveDTO): Promise<void>;
  addEditor(
    reply: FastifyReply,
    documentId: string,
    editorId: string,
    body: DocumentEditorsAddSingleDTO,
  ): Promise<void>;
  removeEditor(reply: FastifyReply, documentId: string, editorId: string): Promise<void>;
}

/** Handler name → route kind: which of the app's route decorators each handler receives. */
export const DOCUMENT_ROUTE_KINDS: Record<keyof DocumentControllerHandlers, KnowledgeRouteKind> = {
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

export function buildDocumentController(decorators?: KnowledgeControllerDecorators): Type<DocumentControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class DocumentController implements DocumentControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.documentService);
    private readonly relationships = createRelationshipHandlers(() => this.documentService);

    constructor(
      private readonly documentService: DocumentService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(documentMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    @Get(`${documentMeta.endpoint}/:documentId`)
    @Audit(documentMeta, "documentId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
    ) {
      return this.crud.findById(reply, documentId);
    }

    @Post(documentMeta.endpoint)
    @CacheInvalidate(documentMeta)
    async create(@Res() reply: FastifyReply, @Body() body: DocumentPostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${documentMeta.endpoint}/:documentId`)
    @ValidateId("documentId")
    @CacheInvalidate(documentMeta, "documentId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: DocumentPutDTO) {
      return this.crud.update(reply, body);
    }

    @Delete(`${documentMeta.endpoint}/:documentId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(documentMeta, "documentId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
    ) {
      return this.crud.delete(reply, documentId);
    }

    @Get(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${DocumentDescriptor.model.endpoint}`)
    async findByCommunityOfExpertise(
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
        id: communityOfExpertiseId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId/${DocumentDescriptor.model.endpoint}`)
    async findByTaxonomy(
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        id: taxonomyId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: `users/:userId/edited-documents` (the generator emitted the alias-meta path
    // `editor/:editorId/documents`, which is not a route this API exposes).
    @Get(`${userMeta.endpoint}/:userId/edited-${DocumentDescriptor.model.endpoint}`)
    async findByEditor(
      @Res() reply: FastifyReply,
      @Param("userId") editorId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DocumentDescriptor.relationshipKeys.editor,
        id: editorId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: `users/:userId/documents`. The generator skips `contextKey` relationships,
    // so the author route is declared by hand.
    @Get(`${userMeta.endpoint}/:userId/${DocumentDescriptor.model.endpoint}`)
    async findByAuthor(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: DocumentDescriptor.relationshipKeys.author,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4 / spec §5.2 — editorial status transitions.
    @Post(`${documentMeta.endpoint}/:documentId/${KNOWLEDGE_ENDPOINT_SEGMENTS.propose}`)
    @CacheInvalidate(documentMeta, "documentId")
    async propose(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
    ) {
      const response = await this.documentService.propose({ id: documentId });
      reply.send(response);
    }

    @Post(`${documentMeta.endpoint}/:documentId/${KNOWLEDGE_ENDPOINT_SEGMENTS.approve}`)
    @CacheInvalidate(documentMeta, "documentId")
    async approve(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
    ) {
      const response = await this.documentService.approve({ id: documentId });
      reply.send(response);
    }

    @Post(`${documentMeta.endpoint}/:documentId/${KNOWLEDGE_ENDPOINT_SEGMENTS.reject}`)
    @CacheInvalidate(documentMeta, "documentId")
    async reject(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
    ) {
      const response = await this.documentService.reject({ id: documentId });
      reply.send(response);
    }

    // C4 / spec §6 — merge one language into the stored translation maps.
    @Patch(`${documentMeta.endpoint}/:documentId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(documentMeta, "documentId")
    async patchTranslations(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.documentService.patchTranslations({
        id: documentId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }

    // Batch add taxonomies
    @Post(`${documentMeta.endpoint}/:documentId/${taxonomyMeta.endpoint}`)
    async addTaxonomies(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Body() body: DocumentTaxonomiesAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        documentId,
        DocumentDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Batch remove taxonomies
    @Delete(`${documentMeta.endpoint}/:documentId/${taxonomyMeta.endpoint}`)
    async removeTaxonomies(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Body() body: DocumentTaxonomiesRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        documentId,
        DocumentDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Single add taxonomy
    @Post(`${documentMeta.endpoint}/:documentId/${taxonomyMeta.endpoint}/:taxonomyId`)
    async addTaxonomy(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Param("taxonomyId") taxonomyId: string,
      @Body() _body: DocumentTaxonomiesAddSingleDTO,
    ) {
      const response = await this.documentService.addToRelationshipFromDTO({
        id: documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        data: { id: taxonomyId, type: taxonomyMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove taxonomy
    @Delete(`${documentMeta.endpoint}/:documentId/${taxonomyMeta.endpoint}/:taxonomyId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeTaxonomy(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Param("taxonomyId") taxonomyId: string,
    ) {
      await this.documentService.removeFromRelationshipFromDTO({
        id: documentId,
        relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        data: [{ id: taxonomyId, type: taxonomyMeta.endpoint }],
      });
      reply.send();
    }

    // Batch add editors
    @Post(`${documentMeta.endpoint}/:documentId/${userMeta.endpoint}`)
    async addEditors(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Body() body: DocumentEditorsAddDTO,
    ) {
      return this.relationships.addToRelationship(
        reply,
        documentId,
        DocumentDescriptor.relationshipKeys.editor,
        body.data,
      );
    }

    // Batch remove editors
    @Delete(`${documentMeta.endpoint}/:documentId/${userMeta.endpoint}`)
    async removeEditors(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Body() body: DocumentEditorsRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        documentId,
        DocumentDescriptor.relationshipKeys.editor,
        body.data,
      );
    }

    // Single add editor
    @Post(`${documentMeta.endpoint}/:documentId/${userMeta.endpoint}/:editorId`)
    async addEditor(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Param("editorId") editorId: string,
      @Body() _body: DocumentEditorsAddSingleDTO,
    ) {
      const response = await this.documentService.addToRelationshipFromDTO({
        id: documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        data: { id: editorId, type: userMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove editor
    @Delete(`${documentMeta.endpoint}/:documentId/${userMeta.endpoint}/:editorId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeEditor(
      @Res() reply: FastifyReply,
      @Param("documentId") documentId: string,
      @Param("editorId") editorId: string,
    ) {
      await this.documentService.removeFromRelationshipFromDTO({
        id: documentId,
        relationship: DocumentDescriptor.relationshipKeys.editor,
        data: [{ id: editorId, type: userMeta.endpoint }],
      });
      reply.send();
    }
  }

  decorateRoutes(DocumentController, DOCUMENT_ROUTE_KINDS, decorators);
  return decorateClass(DocumentController, decorators?.controller ?? []);
}
