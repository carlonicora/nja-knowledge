import type { Type } from "@nestjs/common";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";
import { JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { Controller, Get, Query, Res, UseGuards } from "@nestjs/common";
// `import type`: FastifyReply is an interface used in a decorated method
// signature. Under TS 6 with isolatedModules + emitDecoratorMetadata a value
// import is TS1272.
import type { FastifyReply } from "fastify";
import { accessRequestMeta } from "../entities/access-request.meta";
import { AccessRequestService } from "../services/access-request.service";

/** The handlers `buildAccessRequestController` puts on the controller: the type a caller of the built class sees. */
export interface AccessRequestControllerHandlers {
  findPending(reply: FastifyReply, query: any): Promise<void>;
}

/** Route kind of every handler, by the package's route-kind rule. */
export const ACCESS_REQUEST_ROUTE_KINDS: Record<keyof AccessRequestControllerHandlers, KnowledgeRouteKind> = {
  findPending: "list",
};

export function buildAccessRequestController(
  decorators?: KnowledgeControllerDecorators,
): Type<AccessRequestControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class AccessRequestController implements AccessRequestControllerHandlers {
    constructor(private readonly accessRequestService: AccessRequestService) {}

    @Get(accessRequestMeta.endpoint)
    async findPending(@Res() reply: FastifyReply, @Query() query: any) {
      reply.send(await this.accessRequestService.findPending({ query }));
    }
  }

  decorateRoutes(AccessRequestController, ACCESS_REQUEST_ROUTE_KINDS, decorators);
  return decorateClass(AccessRequestController, decorators?.controller ?? []);
}
