import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { ArticleInput, ArticleInterface } from "./ArticleInterface";
import { Article } from "./Article";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class ArticleService extends AbstractService {
  static async findOne(params: { id: string }): Promise<ArticleInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Article, id: params.id });
    if (KnowledgeModules.Article.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Article.inclusions.lists.fields);
    if (KnowledgeModules.Article.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Article.inclusions.lists.types);
    return this.callApi<ArticleInterface>({
      type: KnowledgeModules.Article,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<ArticleInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Article });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Article.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Article.inclusions.lists.fields);
    if (KnowledgeModules.Article.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Article.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Article,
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
  }): Promise<ArticleInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.CommunityOfExpertise,
      id: params.communityOfExpertiseId,
      childEndpoint: KnowledgeModules.Article,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Article.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Article.inclusions.lists.fields);
    if (KnowledgeModules.Article.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Article.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByTaxonomy(params: {
    taxonomyId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<ArticleInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Taxonomy,
      id: params.taxonomyId,
      childEndpoint: KnowledgeModules.Article,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Article.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Article.inclusions.lists.fields);
    if (KnowledgeModules.Article.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Article.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByAuthor(params: {
    authorId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<ArticleInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.authorId,
      childEndpoint: KnowledgeModules.Article,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Article.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Article.inclusions.lists.fields);
    if (KnowledgeModules.Article.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Article.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByEditor(params: {
    editorId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<ArticleInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.editorId,
      childEndpoint: `edited-${KnowledgeModules.Article.name}`,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Article.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Article.inclusions.lists.fields);
    if (KnowledgeModules.Article.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Article.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: ArticleInput): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Article }).generate(),
      input: params,
    });
  }

  static async update(params: ArticleInput): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Article, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<ArticleInput, "id">>): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Article, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { articleId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Article, id: params.articleId }).generate(),
    });
  }

  /**
   * Editorial workflow (C4 / spec §5.2). The API enforces who may act; a caller without the
   * right gets a 403 that the UI surfaces as a toast.
   */
  static async propose(params: { id: string }): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Article,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.propose,
      }).generate(),
    });
  }

  static async approve(params: { id: string }): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Article,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.approve,
      }).generate(),
    });
  }

  static async reject(params: { id: string }): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Article,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.reject,
      }).generate(),
    });
  }

  /** `PATCH articles/:id/translations` — body built by the model, never by hand (C9). */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Article,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new Article().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }
}
