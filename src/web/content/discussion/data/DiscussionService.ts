import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { DiscussionInput, DiscussionInterface } from "./DiscussionInterface";
import { ArticleInterface } from "../../article/data/ArticleInterface";
import { Discussion } from "./Discussion";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class DiscussionService extends AbstractService {
  static async findOne(params: { id: string }): Promise<DiscussionInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Discussion, id: params.id });
    if (KnowledgeModules.Discussion.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Discussion.inclusions.lists.fields);
    if (KnowledgeModules.Discussion.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Discussion.inclusions.lists.types);
    return this.callApi<DiscussionInterface>({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<DiscussionInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Discussion });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Discussion.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Discussion.inclusions.lists.fields);
    if (KnowledgeModules.Discussion.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Discussion.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Discussion,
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
  }): Promise<DiscussionInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.CommunityOfExpertise,
      id: params.communityOfExpertiseId,
      childEndpoint: KnowledgeModules.Discussion,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Discussion.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Discussion.inclusions.lists.fields);
    if (KnowledgeModules.Discussion.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Discussion.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Discussion,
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
  }): Promise<DiscussionInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Taxonomy,
      id: params.taxonomyId,
      childEndpoint: KnowledgeModules.Discussion,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Discussion.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Discussion.inclusions.lists.fields);
    if (KnowledgeModules.Discussion.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Discussion.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Discussion,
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
  }): Promise<DiscussionInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.authorId,
      childEndpoint: KnowledgeModules.Discussion,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Discussion.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Discussion.inclusions.lists.fields);
    if (KnowledgeModules.Discussion.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Discussion.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByArticle(params: {
    articleId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<DiscussionInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Article,
      id: params.articleId,
      childEndpoint: KnowledgeModules.Discussion,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Discussion.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Discussion.inclusions.lists.fields);
    if (KnowledgeModules.Discussion.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Discussion.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: DiscussionInput): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Discussion }).generate(),
      input: params,
    });
  }

  static async update(params: DiscussionInput): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Discussion, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<DiscussionInput, "id">>): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Discussion, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { discussionId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Discussion, id: params.discussionId }).generate(),
    });
  }

  /**
   * Editorial workflow (C4 / spec §5.2). The API enforces who may act; a caller without the
   * right gets a 403 that the UI surfaces as a toast.
   */
  static async propose(params: { id: string }): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Discussion,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.propose,
      }).generate(),
    });
  }

  static async approve(params: { id: string }): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Discussion,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.approve,
      }).generate(),
    });
  }

  static async reject(params: { id: string }): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Discussion,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.reject,
      }).generate(),
    });
  }

  /** `PATCH discussions/:id/translations` — body built by the model, never by hand (C9). */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Discussion,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new Discussion().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }

  /**
   * `PATCH discussions/:id/replies/:replyId/approve` (C4). The route carries a trailing verb
   * after the child id, which `EndpointCreator` models as part of `childId`.
   */
  static async approveReply(params: { id: string; replyId: string }): Promise<DiscussionInterface> {
    return this.callApi({
      type: KnowledgeModules.Discussion,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Discussion,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.replies,
        childId: `${params.replyId}/${KNOWLEDGE_ENDPOINT_SEGMENTS.approve}`,
      }).generate(),
    });
  }

  /** `POST discussions/:id/articles` — returns the Article the discussion generated (spec §5.2). */
  static async generateArticle(params: { id: string }): Promise<ArticleInterface> {
    return this.callApi({
      type: KnowledgeModules.Article,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Discussion,
        id: params.id,
        childEndpoint: KnowledgeModules.Article,
      }).generate(),
    });
  }
}
