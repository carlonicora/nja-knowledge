import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import type { Type } from "@nestjs/common";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";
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
  UseGuards,
} from "@nestjs/common";
// `import type`: FastifyReply is an interface used in a decorated method
// signature. Under TS 6 with isolatedModules + emitDecoratorMetadata a value
// import is TS1272.
import type { AuthenticatedRequest } from "@carlonicora/nestjs-neo4jsonapi";
import type { FastifyReply } from "fastify";

import { ClusterPostDTO } from "../dtos/cluster.post.dto";
import { ClusterPutDTO } from "../dtos/cluster.put.dto";
import { ClusterDescriptor } from "../entities/cluster";
import { accessRequestMeta } from "../../access-request/entities/access-request.meta";
import { clusterMeta } from "../entities/cluster.meta";
import { ClusterService } from "../services/cluster.service";

/** The handlers `buildClusterController` puts on the controller: the type a caller of the built class sees. */
export interface ClusterControllerHandlers {
  findAll(reply: FastifyReply, query: any, search?: string, fetchAll?: boolean, sort?: string): Promise<void>;
  findDirectory(reply: FastifyReply, query: any): Promise<void>;
  findById(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string): Promise<void>;
  create(reply: FastifyReply, body: ClusterPostDTO): Promise<void>;
  update(request: AuthenticatedRequest, reply: FastifyReply, body: ClusterPutDTO): Promise<void>;
  delete(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string): Promise<void>;
  findByParent(
    reply: FastifyReply,
    clusterId: string,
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
  findByManager(
    reply: FastifyReply,
    userId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  findByRequester(
    reply: FastifyReply,
    userId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
  requestAccess(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string): Promise<void>;
  rejectAccess(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string, userId: string): Promise<void>;
  approveAccess(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string, userId: string): Promise<void>;
  removeMember(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string, userId: string): Promise<void>;
  addManager(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string, userId: string): Promise<void>;
  removeManager(request: AuthenticatedRequest, reply: FastifyReply, clusterId: string, userId: string): Promise<void>;
}

/** Route kind of every handler, by the package's route-kind rule. */
export const CLUSTER_ROUTE_KINDS: Record<keyof ClusterControllerHandlers, KnowledgeRouteKind> = {
  findAll: "list",
  findById: "readOne",
  create: "create",
  update: "update",
  delete: "delete",
  findDirectory: "list",
  findByParent: "list",
  findByMember: "list",
  findByManager: "list",
  findByRequester: "list",
  requestAccess: "update",
  rejectAccess: "update",
  approveAccess: "update",
  removeMember: "update",
  addManager: "update",
  removeManager: "update",
};

export function buildClusterController(decorators?: KnowledgeControllerDecorators): Type<ClusterControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class ClusterController implements ClusterControllerHandlers {
    private readonly crud = createCrudHandlers(() => this.clusterService);
    private readonly relationships = createRelationshipHandlers(() => this.clusterService);

    constructor(
      private readonly clusterService: ClusterService,
      private readonly cacheService: CacheService,
      private readonly auditService: AuditService,
    ) {}

    @Get(clusterMeta.endpoint)
    async findAll(
      @Res() reply: FastifyReply,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.crud.findAll(reply, { query, search, fetchAll, sort });
    }

    /**
     * Discovery list. MUST stay declared before `:clusterId` — Nest matches routes
     * in declaration order and `clusters/directory` would otherwise be swallowed
     * by `clusters/:clusterId`.
     */
    @Get(`${clusterMeta.endpoint}/${KNOWLEDGE_ENDPOINT_SEGMENTS.directory}`)
    async findDirectory(@Res() reply: FastifyReply, @Query() query: any) {
      const response = await this.clusterService.findDirectory({ query });
      reply.send(response);
    }

    @Get(`${clusterMeta.endpoint}/:clusterId`)
    @Audit(clusterMeta, "clusterId")
    async findById(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
    ) {
      return this.crud.findById(reply, clusterId);
    }

    @Post(clusterMeta.endpoint)
    @CacheInvalidate(clusterMeta)
    async create(@Res() reply: FastifyReply, @Body() body: ClusterPostDTO) {
      return this.crud.create(reply, body);
    }

    @Put(`${clusterMeta.endpoint}/:clusterId`)
    @ValidateId("clusterId")
    @CacheInvalidate(clusterMeta, "clusterId")
    async update(@Req() request: AuthenticatedRequest, @Res() reply: FastifyReply, @Body() body: ClusterPutDTO) {
      return this.crud.update(reply, body);
    }

    @Delete(`${clusterMeta.endpoint}/:clusterId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async delete(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
    ) {
      return this.crud.delete(reply, clusterId);
    }

    @Get(`${clusterMeta.endpoint}/:clusterId/${ClusterDescriptor.model.endpoint}`)
    async findByParent(
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ClusterDescriptor.relationshipKeys.parent,
        id: clusterId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // GET users/:userId/clusters — the clusters the user is a member of.
    @Get(`${userMeta.endpoint}/:userId/${ClusterDescriptor.model.endpoint}`)
    async findByMember(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ClusterDescriptor.relationshipKeys.member,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // GET users/:userId/managed-clusters — every to-many user relationship on
    // Cluster resolves to the same `users/:userId/clusters` path, so the manager
    // and requester lists are disambiguated by prefix (same shape as C4's
    // `users/:userId/edited-documents`).
    @Get(`${userMeta.endpoint}/:userId/managed-${ClusterDescriptor.model.endpoint}`)
    async findByManager(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ClusterDescriptor.relationshipKeys.manager,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // GET users/:userId/requested-clusters — pending access requests of a user.
    @Get(`${userMeta.endpoint}/:userId/requested-${ClusterDescriptor.model.endpoint}`)
    async findByRequester(
      @Res() reply: FastifyReply,
      @Param("userId") userId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      return this.relationships.findByRelated(reply, {
        relationship: ClusterDescriptor.relationshipKeys.requester,
        id: userId,
        query,
        search,
        fetchAll,
        sort,
      });
    }

    // POST clusters/:clusterId/access-requests — the current user asks to join.
    @Post(`${clusterMeta.endpoint}/:clusterId/${accessRequestMeta.endpoint}`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async requestAccess(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
    ) {
      await this.clusterService.requestAccess({ id: clusterId });
      reply.send();
    }

    // DELETE clusters/:clusterId/access-requests/:userId — reject or withdraw.
    @Delete(`${clusterMeta.endpoint}/:clusterId/${accessRequestMeta.endpoint}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async rejectAccess(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Param("userId") userId: string,
    ) {
      await this.clusterService.rejectAccess({ id: clusterId, userId });
      reply.send();
    }

    // POST clusters/:clusterId/members/:userId — approve a pending request.
    @Post(`${clusterMeta.endpoint}/:clusterId/${KNOWLEDGE_ENDPOINT_SEGMENTS.members}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async approveAccess(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Param("userId") userId: string,
    ) {
      await this.clusterService.approveAccess({ id: clusterId, userId });
      reply.send();
    }

    // DELETE clusters/:clusterId/members/:userId
    @Delete(`${clusterMeta.endpoint}/:clusterId/${KNOWLEDGE_ENDPOINT_SEGMENTS.members}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async removeMember(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Param("userId") userId: string,
    ) {
      await this.clusterService.removeMember({ id: clusterId, userId });
      reply.send();
    }

    // POST clusters/:clusterId/managers/:userId
    @Post(`${clusterMeta.endpoint}/:clusterId/${KNOWLEDGE_ENDPOINT_SEGMENTS.managers}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async addManager(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Param("userId") userId: string,
    ) {
      await this.clusterService.addManager({ id: clusterId, userId });
      reply.send();
    }

    // DELETE clusters/:clusterId/managers/:userId
    @Delete(`${clusterMeta.endpoint}/:clusterId/${KNOWLEDGE_ENDPOINT_SEGMENTS.managers}/:userId`)
    @HttpCode(HttpStatus.NO_CONTENT)
    @CacheInvalidate(clusterMeta, "clusterId")
    async removeManager(
      // The request carries the route params @Audit / @ValidateId / @CacheInvalidate read.
      @Req() _req: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Param("userId") userId: string,
    ) {
      await this.clusterService.removeManager({ id: clusterId, userId });
      reply.send();
    }
  }

  decorateRoutes(ClusterController, CLUSTER_ROUTE_KINDS, decorators);
  return decorateClass(ClusterController, decorators?.controller ?? []);
}
