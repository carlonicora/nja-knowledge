import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { Cluster } from "./Cluster";
import { ClusterInput, ClusterInterface } from "./ClusterInterface";
import { KnowledgeModules } from "../../../knowledge.registry";

export class ClusterService extends AbstractService {
  static async findOne(params: { id: string }): Promise<ClusterInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Cluster, id: params.id });
    if (KnowledgeModules.Cluster.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Cluster.inclusions.lists.fields);
    if (KnowledgeModules.Cluster.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Cluster.inclusions.lists.types);
    return this.callApi<ClusterInterface>({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<ClusterInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Cluster });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Cluster.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Cluster.inclusions.lists.fields);
    if (KnowledgeModules.Cluster.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Cluster.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Cluster,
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
  }): Promise<ClusterInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Cluster,
      id: params.parentId,
      childEndpoint: KnowledgeModules.Cluster,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Cluster.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Cluster.inclusions.lists.fields);
    if (KnowledgeModules.Cluster.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Cluster.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async create(params: ClusterInput): Promise<ClusterInterface> {
    return this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Cluster }).generate(),
      input: params,
    });
  }

  static async update(params: ClusterInput): Promise<ClusterInterface> {
    return this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Cluster, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<ClusterInput, "id">>): Promise<ClusterInterface> {
    return this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Cluster, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { clusterId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Cluster, id: params.clusterId }).generate(),
    });
  }

  /** `GET clusters/directory` — every cluster in the company, access filter off. */
  static async findDirectory(params: { search?: string } = {}): Promise<ClusterInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Cluster,
      childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.directory,
    });
    if (params.search) endpoint.addAdditionalParam("search", params.search);

    return this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  /** `POST clusters/:id/access-requests` — the current user asks to join. */
  static async requestAccess(params: { id: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.accessRequests,
      }).generate(),
    });
  }

  /** `DELETE clusters/:id/access-requests/:userId` — manager rejects, or the requester withdraws. */
  static async rejectAccess(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.accessRequests,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `POST clusters/:id/members/:userId` — manager approves the request. */
  static async approveAccess(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.members,
        childId: params.userId,
      }).generate(),
    });
  }

  /**
   * `POST clusters/:id/members/:userId` — the same route as `approveAccess`: the API
   * creates PART_OF and drops any pending request, so a manager can add a member
   * directly without a request existing.
   */
  static async addMember(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.members,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `DELETE clusters/:id/members/:userId`. */
  static async removeMember(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.members,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `POST clusters/:id/managers/:userId`. */
  static async addManager(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.managers,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `DELETE clusters/:id/managers/:userId`. */
  static async removeManager(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.managers,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `PATCH clusters/:id/translations` — merges one language into the stored maps. */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<ClusterInterface> {
    return this.callApi({
      type: KnowledgeModules.Cluster,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Cluster,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new Cluster().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }
}
