import { AbstractService, JsonApiService, JsonApiSingleDocument } from "@carlonicora/nestjs-neo4jsonapi";
import { ForbiddenException, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { mergeTranslations } from "../../../common/translation.merge";
import { AccessCypher } from "../../access/access.cypher";
import {
  CommunityOfExpertise,
  CommunityOfExpertiseDescriptor,
} from "../../community-of-expertise/entities/community-of-expertise";
import { CommunityOfExpertiseTranslationsRepository } from "../repositories/community-of-expertise-translations.repository";

/**
 * Stored translations for a CommunityOfExpertise — twin of `ClusterTranslationsService`. Only the
 * `translation` map is written back.
 */
@Injectable()
export class CommunityOfExpertiseTranslationsService extends AbstractService<
  CommunityOfExpertise,
  typeof CommunityOfExpertiseDescriptor.relationships
> {
  protected readonly descriptor = CommunityOfExpertiseDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly communityRepository: CommunityOfExpertiseTranslationsRepository,
    clsService: ClsService,
  ) {
    super(jsonApiService, communityRepository, clsService, CommunityOfExpertiseDescriptor.model);
  }

  async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<JsonApiSingleDocument> {
    const allowed = await this.communityRepository.userCan({
      id: params.id,
      predicate: AccessCypher.communityManaged,
    });
    if (!allowed) throw new ForbiddenException();

    const current = await this.communityRepository.findById({ id: params.id });
    const { translation } = mergeTranslations({ translation: current.translation }, params.language, params.fields);

    await this.communityRepository.patch({ id: params.id, translation });

    return this.findById({ id: params.id });
  }
}
