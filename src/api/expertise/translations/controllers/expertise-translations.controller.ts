import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import type { Type } from "@nestjs/common";
import { decorateClass, decorateRoutes } from "../../../common/decorate";
import type { KnowledgeControllerDecorators, KnowledgeRouteKind } from "../../../config/knowledge.config";
import { CacheInvalidate, CacheService, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { Body, Controller, Param, Patch, Req, Res, UseGuards } from "@nestjs/common";
// `import type`: FastifyReply / AuthenticatedRequest are interfaces used in a
// decorated method signature. Under TS 6 with isolatedModules +
// emitDecoratorMetadata a value import is TS1272.
import type { AuthenticatedRequest } from "@carlonicora/nestjs-neo4jsonapi";
import type { FastifyReply } from "fastify";
import { TranslationPatchDTO } from "../../../common/translation-patch.dto";
import { clusterMeta } from "../../cluster/entities/cluster.meta";
import { communityOfExpertiseMeta } from "../../community-of-expertise/entities/community-of-expertise.meta";
import { ClusterTranslationsService } from "../services/cluster-translations.service";
import { CommunityOfExpertiseTranslationsService } from "../services/community-of-expertise-translations.service";

/** The handlers `buildExpertiseTranslationsController` puts on the controller: the type a caller of the built class sees. */
export interface ExpertiseTranslationsControllerHandlers {
  patchCluster(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    clusterId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
  patchCommunity(
    request: AuthenticatedRequest,
    reply: FastifyReply,
    communityOfExpertiseId: string,
    body: TranslationPatchDTO,
  ): Promise<void>;
}

/** Route kind of every handler, by the package's route-kind rule. */
export const EXPERTISE_TRANSLATIONS_ROUTE_KINDS: Record<
  keyof ExpertiseTranslationsControllerHandlers,
  KnowledgeRouteKind
> = {
  patchCluster: "update",
  patchCommunity: "update",
};

export function buildExpertiseTranslationsController(
  decorators?: KnowledgeControllerDecorators,
): Type<ExpertiseTranslationsControllerHandlers> {
  @UseGuards(JwtAuthGuard)
  @Controller()
  class ExpertiseTranslationsController implements ExpertiseTranslationsControllerHandlers {
    constructor(
      private readonly clusterTranslationsService: ClusterTranslationsService,
      private readonly communityOfExpertiseTranslationsService: CommunityOfExpertiseTranslationsService,
      private readonly cacheService: CacheService,
    ) {}

    @Patch(`${clusterMeta.endpoint}/:clusterId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(clusterMeta, "clusterId")
    async patchCluster(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("clusterId") clusterId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.clusterTranslationsService.patchTranslations({
        id: clusterId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }

    @Patch(`${communityOfExpertiseMeta.endpoint}/:communityOfExpertiseId/${KNOWLEDGE_ENDPOINT_SEGMENTS.translations}`)
    @CacheInvalidate(communityOfExpertiseMeta, "communityOfExpertiseId")
    async patchCommunity(
      @Req() request: AuthenticatedRequest,
      @Res() reply: FastifyReply,
      @Param("communityOfExpertiseId") communityOfExpertiseId: string,
      @Body() body: TranslationPatchDTO,
    ) {
      const response = await this.communityOfExpertiseTranslationsService.patchTranslations({
        id: communityOfExpertiseId,
        language: body.data.attributes.language,
        fields: body.data.attributes.fields,
      });
      reply.send(response);
    }
  }

  decorateRoutes(ExpertiseTranslationsController, EXPERTISE_TRANSLATIONS_ROUTE_KINDS, decorators);
  return decorateClass(ExpertiseTranslationsController, decorators?.controller ?? []);
}
