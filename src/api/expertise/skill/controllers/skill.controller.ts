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
import { taxonomyMeta } from "../../taxonomy/entities/taxonomy.meta";
import { userMeta } from "@carlonicora/nestjs-neo4jsonapi";

import { SkillPostDTO } from "../dtos/skill.post.dto";
import { SkillPutDTO } from "../dtos/skill.put.dto";
import {
  SkillTaxonomiesAddDTO,
  SkillTaxonomiesAddSingleDTO,
  SkillTaxonomiesRemoveDTO,
  SkillUsersAddDTO,
  SkillUsersRemoveDTO,
} from "../dtos/skill.relationship.dto";
// `proficiency` is a closed vocabulary, so the single-add body comes from the
// dedicated DTO rather than the generated free-string one.
import { SkillUsersAddSingleDTO } from "../dtos/skill-user.relationship.dto";
import { SkillProficiencyDTO } from "../dtos/skill-proficiency.dto";
import { TranslationPatchDTO } from "../../../common/translation-patch.dto";
import { SkillDescriptor } from "../entities/skill";
import { skillMeta } from "../entities/skill.meta";
import { SkillService } from "../services/skill.service";

/** The handlers `buildSkillController` puts on the controller: the type a caller of the built class sees. */
export interface SkillControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, skillId: string): Promise<void>;
  create(reply: FastifyReply, body: SkillPostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: SkillPutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, skillId: string): Promise<void>;
  findByTaxonomy(
    reply: FastifyReply,
    taxonomyId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByUser(
    reply: FastifyReply,
    userId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  addTaxonomies(reply: FastifyReply, skillId: string, body: SkillTaxonomiesAddDTO): Promise<void>;
  removeTaxonomies(reply: FastifyReply, skillId: string, body: SkillTaxonomiesRemoveDTO): Promise<void>;
  addTaxonomy(
    reply: FastifyReply,
    skillId: string,
    taxonomyId: string,
    body: SkillTaxonomiesAddSingleDTO,
  ): Promise<void>;
  removeTaxonomy(reply: FastifyReply, skillId: string, taxonomyId: string): Promise<void>;
  addUsers(reply: FastifyReply, skillId: string, body: SkillUsersAddDTO): Promise<void>;
  removeUsers(reply: FastifyReply, skillId: string, body: SkillUsersRemoveDTO): Promise<void>;
  addUser(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    skillId: string,
    userId: string,
    body: SkillUsersAddSingleDTO,
  ): Promise<void>;
  removeUser(reply: FastifyReply, skillId: string, userId: string): Promise<void>;
  updateProficiency(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    skillId: string,
    userId: string,
    body: SkillProficiencyDTO,
  ): Promise<void>;
  patchTranslations(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    skillId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
}

/** Route kind of every handler, by the package's route-kind rule. */
export const SKILL_ROUTE_KINDS: Record<keyof SkillControllerHandlers, KnowledgeRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findByTaxonomy: "list",
  findByUser: "list",
  addTaxonomies: "update",
  removeTaxonomies: "update",
  addTaxonomy: "update",
  removeTaxonomy: "update",
  addUsers: "update",
  removeUsers: "update",
  addUser: "update",
  removeUser: "update",
  updateProficiency: "update",
  patchTranslations: "update",
};

export function buildSkillController(decorators?: KnowledgeControllerDecorators): Type<SkillControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class SkillController implements SkillControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.skillService);
    private readonly relationships = createRelationshipHandlers(() => this.skillService);

    constructor(
      private readonly skillService: SkillService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(skillMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    @Get(`${skillMeta.endpoint}/:skillId`)
    @Audit(skillMeta, "skillId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
    ) {
      return this.crud.findById(reply, skillId);
    }

    @Post(skillMeta.endpoint)
    @CacheInvalidate(skillMeta)
    async create(@Res() reply: FastifyReply, @Body() body: SkillPostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${skillMeta.endpoint}/:skillId`)
    @ValidateId("skillId")
    @CacheInvalidate(skillMeta, "skillId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: SkillPutDTO) {
      return this.crud.update(reply, body);
    }

    @Delete(`${skillMeta.endpoint}/:skillId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(skillMeta, "skillId")
    async delete(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Param("skillId") skillId: string) {
      return this.crud.delete(reply, skillId);
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId/${SkillDescriptor.model.endpoint}`)
    async findByTaxonomy(
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        id: taxonomyId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(`${userMeta.endpoint}/:userId/${SkillDescriptor.model.endpoint}`)
    async findByUser(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: SkillDescriptor.relationshipKeys.user,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // Batch add taxonomies
    @Post(`${skillMeta.endpoint}/:skillId/${taxonomyMeta.endpoint}`)
    async addTaxonomies(
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Body() body: SkillTaxonomiesAddDTO,
    ) {
      return this.relationships.addToRelationship(reply, skillId, SkillDescriptor.relationshipKeys.taxonomy, body.data);
    }

    // Batch remove taxonomies
    @Delete(`${skillMeta.endpoint}/:skillId/${taxonomyMeta.endpoint}`)
    async removeTaxonomies(
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Body() body: SkillTaxonomiesRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        skillId,
        SkillDescriptor.relationshipKeys.taxonomy,
        body.data,
      );
    }

    // Single add taxonomy
    @Post(`${skillMeta.endpoint}/:skillId/${taxonomyMeta.endpoint}/:taxonomyId`)
    async addTaxonomy(
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Param("taxonomyId") taxonomyId: string,
      @Body() _body: SkillTaxonomiesAddSingleDTO,
    ) {
      const response = await this.skillService.addToRelationshipFromDTO({
        id: skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        data: { id: taxonomyId, type: taxonomyMeta.endpoint },
      });
      reply.send(response);
    }

    // Single remove taxonomy
    @Delete(`${skillMeta.endpoint}/:skillId/${taxonomyMeta.endpoint}/:taxonomyId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeTaxonomy(
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Param("taxonomyId") taxonomyId: string,
    ) {
      await this.skillService.removeFromRelationshipFromDTO({
        id: skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        data: [{ id: taxonomyId, type: taxonomyMeta.endpoint }],
      });
      reply.send();
    }

    // Batch add users
    @Post(`${skillMeta.endpoint}/:skillId/${userMeta.endpoint}`)
    async addUsers(@Res() reply: FastifyReply, @Param("skillId") skillId: string, @Body() body: SkillUsersAddDTO) {
      return this.relationships.addToRelationship(reply, skillId, SkillDescriptor.relationshipKeys.user, body.data);
    }

    // Batch remove users
    @Delete(`${skillMeta.endpoint}/:skillId/${userMeta.endpoint}`)
    async removeUsers(
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Body() body: SkillUsersRemoveDTO,
    ) {
      return this.relationships.removeFromRelationship(
        reply,
        skillId,
        SkillDescriptor.relationshipKeys.user,
        body.data,
      );
    }

    // C4: POST skills/:skillId/users/:userId — claim a skill at a proficiency
    @Post(`${skillMeta.endpoint}/:skillId/${userMeta.endpoint}/:userId`)
    @CacheInvalidate(skillMeta, "skillId")
    async addUser(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Param("userId") userId: string,
      @Body() body: SkillUsersAddSingleDTO,
    ) {
      const response = await this.skillService.claim({
        id: skillId,
        userId,
        proficiency: body.data?.meta?.proficiency,
      });
      reply.send(response);
    }

    // Single remove user
    @Delete(`${skillMeta.endpoint}/:skillId/${userMeta.endpoint}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    async removeUser(@Res() reply: FastifyReply, @Param("skillId") skillId: string, @Param("userId") userId: string) {
      await this.skillService.removeFromRelationshipFromDTO({
        id: skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        data: [{ id: userId, type: userMeta.endpoint }],
      });
      reply.send();
    }

    // C4: PATCH skills/:skillId/users/:userId/proficiency
    @Patch(`${skillMeta.endpoint}/:skillId/${userMeta.endpoint}/:userId/proficiency`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(skillMeta, "skillId")
    async updateProficiency(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Param("userId") userId: string,
      @Body() body: SkillProficiencyDTO,
    ) {
      await this.skillService.updateProficiency({
        id: skillId,
        userId,
        proficiency: body.data.attributes.proficiency,
      });
      reply.send();
    }

    // C4: PATCH skills/:skillId/translations
    @Patch(`${skillMeta.endpoint}/:skillId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(skillMeta, "skillId")
    async patchTranslations(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("skillId") skillId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.skillService.patchTranslations({
        id: skillId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }
  }

  decorateRoutes(SkillController, SKILL_ROUTE_KINDS, decorators);
  return decorateClass(SkillController, decorators?.controller ?? []);
}
