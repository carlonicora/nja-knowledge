import { Controller, Get, Param, Query, Res, Type, UseGuards } from "@nestjs/common";
// `import type`: FastifyReply is an interface used in a decorated method
// signature. Under TS 6 with isolatedModules + emitDecoratorMetadata a value
// import is TS1272.
import type { FastifyReply } from "fastify";
import { contentMeta, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { ContentExtensionService } from "../services/content-extension.service";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";

/** The handlers `buildContentExtensionController` puts on the controller: the type a caller of the built class sees. */
export interface ContentExtensionControllerHandlers {
  findForUserFeed(reply: FastifyReply, query: any, fetchAll?: boolean): Promise<void>;
  findByTaxonomy(
    reply: FastifyReply,
    taxonomyId: string,
    query: any,
    search?: string,
    fetchAll?: boolean,
    sort?: string,
  ): Promise<void>;
}

/** Handler name → route kind: which of the app's route decorators each handler receives. */
export const CONTENT_EXTENSION_ROUTE_KINDS: Record<keyof ContentExtensionControllerHandlers, KnowledgeRouteKind> = {
  findForUserFeed: "list",
  findByTaxonomy: "list",
};

export function buildContentExtensionController(
  decorators?: KnowledgeControllerDecorators,
): Type<ContentExtensionControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class ContentExtensionController implements ContentExtensionControllerHandlers {
    constructor(private readonly contentExtensionService: ContentExtensionService) {}

    @Get(`${contentMeta.endpoint}/feed`)
    async findForUserFeed(@Res() reply: FastifyReply, @Query() query: any, @Query("fetchAll") fetchAll?: boolean) {
      const response = await this.contentExtensionService.findForUserFeed({ query, fetchAll });
      reply.send(response);
    }

    @Get(`${taxonomyMeta.endpoint}/:taxonomyId/${contentMeta.endpoint}`)
    async findByTaxonomy(
      @Res() reply: FastifyReply,
      @Param("taxonomyId") taxonomyId: string,
      @Query() query: any,
      @Query("search") search?: string,
      @Query("fetchAll") fetchAll?: boolean,
      @Query("sort") sort?: string,
    ) {
      const response = await this.contentExtensionService.findByTaxonomy({
        taxonomyId,
        term: search,
        query,
        fetchAll,
        sort,
      });
      reply.send(response);
    }
  }

  decorateRoutes(ContentExtensionController, CONTENT_EXTENSION_ROUTE_KINDS, decorators);
  return decorateClass(ContentExtensionController, decorators?.controller ?? []);
}
