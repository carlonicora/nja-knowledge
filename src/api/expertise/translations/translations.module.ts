import { AuditModule } from "@carlonicora/nestjs-neo4jsonapi";
import { Module } from "@nestjs/common";
import { ClusterTranslationsRepository } from "./repositories/cluster-translations.repository";
import { CommunityOfExpertiseTranslationsRepository } from "./repositories/community-of-expertise-translations.repository";
import { ClusterTranslationsService } from "./services/cluster-translations.service";
import { CommunityOfExpertiseTranslationsService } from "./services/community-of-expertise-translations.service";

/**
 * `PATCH clusters/:clusterId/translations` and
 * `PATCH communities-of-expertise/:communityOfExpertiseId/translations`.
 *
 * Kept out of ClusterModule / CommunityOfExpertiseModule so the file sets of
 * the parallel tasks stay disjoint. It declares its own repositories over the
 * existing descriptors; the models are registered by the owning modules.
 */
@Module({
  providers: [
    ClusterTranslationsRepository,
    CommunityOfExpertiseTranslationsRepository,
    ClusterTranslationsService,
    CommunityOfExpertiseTranslationsService,
  ],
  exports: [ClusterTranslationsService, CommunityOfExpertiseTranslationsService],
  imports: [AuditModule],
})
export class TranslationsModule {}
