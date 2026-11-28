import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { Taxonomy } from "./Taxonomy";
import { TaxonomyInput, TaxonomyInterface } from "./TaxonomyInterface";
import { KnowledgeModules } from "../../../knowledge.registry";

export class TaxonomyService extends AbstractService {
  static async findOne(params: { id: string }): Promise<TaxonomyInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Taxonomy, id: params.id });
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Taxonomy.inclusions.lists.fields);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Taxonomy.inclusions.lists.types);
    return this.callApi<TaxonomyInterface>({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<TaxonomyInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Taxonomy });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Taxonomy.inclusions.lists.fields);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Taxonomy.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByParent(params: {
    parentId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<TaxonomyInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Taxonomy,
      id: params.parentId,
      childEndpoint: KnowledgeModules.Taxonomy,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Taxonomy.inclusions.lists.fields);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Taxonomy.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByCommunityOfExpertise(params: {
    communityOfExpertiseId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<TaxonomyInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.CommunityOfExpertise,
      id: params.communityOfExpertiseId,
      childEndpoint: KnowledgeModules.Taxonomy,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Taxonomy.inclusions.lists.fields);
    if (KnowledgeModules.Taxonomy.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Taxonomy.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: TaxonomyInput): Promise<TaxonomyInterface> {
    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Taxonomy }).generate(),
      input: params,
    });
  }

  static async update(params: TaxonomyInput): Promise<TaxonomyInterface> {
    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Taxonomy, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<TaxonomyInput, "id">>): Promise<TaxonomyInterface> {
    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Taxonomy, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { taxonomyId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Taxonomy, id: params.taxonomyId }).generate(),
    });
  }

  /** `PATCH taxonomies/:id/translations`. */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<TaxonomyInterface> {
    return this.callApi({
      type: KnowledgeModules.Taxonomy,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Taxonomy,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new Taxonomy().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }
}
