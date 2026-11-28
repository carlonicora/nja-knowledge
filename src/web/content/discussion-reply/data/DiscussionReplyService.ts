import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { DiscussionReplyInput, DiscussionReplyInterface } from "./DiscussionReplyInterface";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class DiscussionReplyService extends AbstractService {
  static async findOne(params: { id: string }): Promise<DiscussionReplyInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.DiscussionReply, id: params.id });
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.DiscussionReply.inclusions.lists.fields);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.DiscussionReply.inclusions.lists.types);
    return this.callApi<DiscussionReplyInterface>({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<DiscussionReplyInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.DiscussionReply });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.DiscussionReply.inclusions.lists.fields);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.DiscussionReply.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByDiscussion(params: {
    discussionId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<DiscussionReplyInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Discussion,
      id: params.discussionId,
      childEndpoint: KnowledgeModules.DiscussionReply,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.DiscussionReply.inclusions.lists.fields);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.DiscussionReply.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.DiscussionReply,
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
  }): Promise<DiscussionReplyInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.authorId,
      childEndpoint: KnowledgeModules.DiscussionReply,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.DiscussionReply.inclusions.lists.fields);
    if (KnowledgeModules.DiscussionReply.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.DiscussionReply.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: DiscussionReplyInput): Promise<DiscussionReplyInterface> {
    return this.callApi({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.DiscussionReply }).generate(),
      input: params,
    });
  }

  static async update(params: DiscussionReplyInput): Promise<DiscussionReplyInterface> {
    return this.callApi({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.DiscussionReply, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(
    params: { id: string } & Partial<Omit<DiscussionReplyInput, "id">>,
  ): Promise<DiscussionReplyInterface> {
    return this.callApi({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.DiscussionReply, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { discussionReplyId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.DiscussionReply,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.DiscussionReply,
        id: params.discussionReplyId,
      }).generate(),
    });
  }
}
