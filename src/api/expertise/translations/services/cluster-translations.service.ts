import { AbstractService, JsonApiService, JsonApiSingleDocument } from "@carlonicora/nestjs-neo4jsonapi";
import { ForbiddenException, Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { mergeTranslations } from "../../../common/translation.merge";
import { AccessCypher } from "../../access/access.cypher";
import { Cluster, ClusterDescriptor } from "../../cluster/entities/cluster";
import { ClusterTranslationsRepository } from "../repositories/cluster-translations.repository";

/**
 * Stored translations for a Cluster. A Cluster carries only `translation` (no abstract/tldr),
 * so only that map is written back.
 */
@Injectable()
export class ClusterTranslationsService extends AbstractService<Cluster, typeof ClusterDescriptor.relationships> {
  protected readonly descriptor = ClusterDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly clusterRepository: ClusterTranslationsRepository,
    clsService: ClsService,
  ) {
    super(jsonApiService, clusterRepository, clsService, ClusterDescriptor.model);
  }

  async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<JsonApiSingleDocument> {
    const allowed = await this.clusterRepository.userCan({
      id: params.id,
      predicate: AccessCypher.clusterManaged,
    });
    if (!allowed) throw new ForbiddenException();

    const current = await this.clusterRepository.findById({ id: params.id });
    const { translation } = mergeTranslations({ translation: current.translation }, params.language, params.fields);

    await this.clusterRepository.patch({ id: params.id, translation });

    return this.findById({ id: params.id });
  }
}
