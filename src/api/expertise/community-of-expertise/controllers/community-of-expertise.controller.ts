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
  userMeta,
  ValidateId,
} from "@carlonicora/nestjs-neo4jsonapi";
import { clusterMeta } from "../../cluster/entities/cluster.meta";

import { CommunityMemberRoleDTO } from "../dtos/community-member-role.dto";
import { CommunityOfExpertisePostDTO } from "../dtos/community-of-expertise.post.dto";
import { CommunityOfExpertisePutDTO } from "../dtos/community-of-expertise.put.dto";
import { CommunityOfExpertiseDescriptor } from "../entities/community-of-expertise";
import { accessRequestMeta } from "../../access-request/entities/access-request.meta";
import { communityOfExpertiseMeta } from "../entities/community-of-expertise.meta";
import { CommunityOfExpertiseService } from "../services/community-of-expertise.service";

/** The handlers `buildCommunityOfExpertiseController` puts on the controller: the type a caller of the built class sees. */
export interface CommunityOfExpertiseControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findDirectory(reply: FastifyReply, query: any): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, communityOfExpertiseId: string): Promise<void>;
  create(reply: FastifyReply, body: CommunityOfExpertisePostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: CommunityOfExpertisePutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, communityOfExpertiseId: string): Promise<void>;
  findByCluster(
    reply: FastifyReply,
    clusterId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByParent(
    reply: FastifyReply,
    communityOfExpertiseId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByMember(
    reply: FastifyReply,
    userId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  requestAccess(request: AuthenticatedRequest, reply: FastifyReply, communityOfExpertiseId: string): Promise<void>;
  rejectAccess(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    userId: string,
  ): Promise<void>;
  approveAccess(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    userId: string,
  ): Promise<void>;
  removeMember(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    userId: string,
  ): Promise<void>;
  updateMemberRole(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    userId: string,
    body: CommunityMemberRoleDTO,
  ): Promise<void>;
  addManager(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    userId: string,
  ): Promise<void>;
  removeManager(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    userId: string,
  ): Promise<void>;
}

/** Route kind of every handler, by the package's route-kind rule. */
export const COMMUNITY_OF_EXPERTISE_ROUTE_KINDS: Record<
  keyof CommunityOfExpertiseControllerHandlers,
  KnowledgeRouteKind
> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findDirectory: "list",
  findByCluster: "list",
  findByParent: "list",
  findByMember: "list",
  requestAccess: "update",
  rejectAccess: "update",
  approveAccess: "update",
  removeMember: "update",
  updateMemberRole: "update",
  addManager: "update",
  removeManager: "update",
};

export function buildCommunityOfExpertiseController(
  decorators?: KnowledgeControllerDecorators,
): Type<CommunityOfExpertiseControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class CommunityOfExpertiseController implements CommunityOfExpertiseControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.communityOfExpertiseService);
    private readonly relationships = createRelationshipHandlers(() => this.communityOfExpertiseService);

    constructor(
      private readonly communityOfExpertiseService: CommunityOfExpertiseService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(communityOfExpertiseMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    // MUST stay above `:communityOfExpertiseId` — Nest matches routes in
    // declaration order, so a later `directory` would be swallowed by the id route.
    @Get(`${communityOfExpertiseMeta.endpoint}/${KNOWLEDGE_ENDPOINT_SEGMENTS.directory}`)
    async findDirectory(@Res() reply: FastifyReply, @Query() query: any) {
      reply.send(await this.communityOfExpertiseService.findDirectory({ query }));
    }

    @Get(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId`)
    @Audit(communityOfExpertiseMeta, "communityOfExpertiseId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
    ) {
      return this.crud.findById(reply, communityOfExpertiseId);
    }

    @Post(communityOfExpertiseMeta.endpoint)
    @CacheInvalidate(communityOfExpertiseMeta)
    async create(@Res() reply: FastifyReply, @Body() body: CommunityOfExpertisePostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId`)
    @ValidateId("communityOfExpertiseId")
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async update(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Body() body: CommunityOfExpertisePutDTO,
    ) {
      return this.crud.update(reply, body);
    }

    @Delete(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
    ) {
      return this.crud.delete(reply, communityOfExpertiseId);
    }

    @Get(`${clusterMeta.endpoint}/:clusterId/${CommunityOfExpertiseDescriptor.model.endpoint}`)
    async findByCluster(
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
        id: clusterId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Get(
      `${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${CommunityOfExpertiseDescriptor.model.endpoint}`,
    )
    async findByParent(
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
        id: communityOfExpertiseId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // C4: the generator emitted `member/:memberId/...` from the alias meta; the
    // contract is `users/:userId/communities-of-expertise`.
    @Get(`${userMeta.endpoint}/:userId/${CommunityOfExpertiseDescriptor.model.endpoint}`)
    async findByMember(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    @Post(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${accessRequestMeta.endpoint}`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async requestAccess(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
    ) {
      await this.communityOfExpertiseService.requestAccess({ id: communityOfExpertiseId });
      reply.send();
    }

    @Delete(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${accessRequestMeta.endpoint}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async rejectAccess(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Param("userId") userId: string,
    ) {
      await this.communityOfExpertiseService.rejectAccess({ id: communityOfExpertiseId, userId });
      reply.send();
    }

    @Post(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${KNOWLEDGE_ENDPOINT_SEGMENTS.members}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async approveAccess(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Param("userId") userId: string,
    ) {
      await this.communityOfExpertiseService.approveAccess({ id: communityOfExpertiseId, userId });
      reply.send();
    }

    @Delete(
      `${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${KNOWLEDGE_ENDPOINT_SEGMENTS.members}/:userId`,
    )
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async removeMember(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Param("userId") userId: string,
    ) {
      await this.communityOfExpertiseService.removeMember({ id: communityOfExpertiseId, userId });
      reply.send();
    }

    @Patch(
      `${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${KNOWLEDGE_ENDPOINT_SEGMENTS.members}/:userId/${KNOWLEDGE_ENDPOINT_SEGMENTS.role}`,
    )
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async updateMemberRole(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Param("userId") userId: string,
      @Body() body: CommunityMemberRoleDTO,
    ) {
      await this.communityOfExpertiseService.updateMemberRole({
        id: communityOfExpertiseId,
        userId,
        role: body.data.attributes.role,
      });
      reply.send();
    }

    @Post(
      `${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${KNOWLEDGE_ENDPOINT_SEGMENTS.managers}/:userId`,
    )
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async addManager(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Param("userId") userId: string,
    ) {
      await this.communityOfExpertiseService.addManager({ id: communityOfExpertiseId, userId });
      reply.send();
    }

    @Delete(
      `${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${KNOWLEDGE_ENDPOINT_SEGMENTS.managers}/:userId`,
    )
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async removeManager(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Param("userId") userId: string,
    ) {
      await this.communityOfExpertiseService.removeManager({ id: communityOfExpertiseId, userId });
      reply.send();
    }
  }

  decorateRoutes(CommunityOfExpertiseController, COMMUNITY_OF_EXPERTISE_ROUTE_KINDS, decorators);
  return decorateClass(CommunityOfExpertiseController, decorators?.controller ?? []);
}
