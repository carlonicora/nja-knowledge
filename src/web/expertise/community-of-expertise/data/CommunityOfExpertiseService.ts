import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { CommunityOfExpertise } from "./CommunityOfExpertise";
import { CommunityOfExpertiseInput, CommunityOfExpertiseInterface } from "./CommunityOfExpertiseInterface";
import { KnowledgeModules } from "../../../knowledge.registry";

export class CommunityOfExpertiseService extends AbstractService {
  static async findOne(params: { id: string }): Promise<CommunityOfExpertiseInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.CommunityOfExpertise, id: params.id });
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.CommunityOfExpertise.inclusions.lists.fields);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.CommunityOfExpertise.inclusions.lists.types);
    return this.callApi<CommunityOfExpertiseInterface>({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<CommunityOfExpertiseInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.CommunityOfExpertise });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.CommunityOfExpertise.inclusions.lists.fields);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.CommunityOfExpertise.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByCluster(params: {
    clusterId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<CommunityOfExpertiseInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Cluster,
      id: params.clusterId,
      childEndpoint: KnowledgeModules.CommunityOfExpertise,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.CommunityOfExpertise.inclusions.lists.fields);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.CommunityOfExpertise.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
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
  }): Promise<CommunityOfExpertiseInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.CommunityOfExpertise,
      id: params.parentId,
      childEndpoint: KnowledgeModules.CommunityOfExpertise,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.CommunityOfExpertise.inclusions.lists.fields);
    if (KnowledgeModules.CommunityOfExpertise.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.CommunityOfExpertise.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async create(params: CommunityOfExpertiseInput): Promise<CommunityOfExpertiseInterface> {
    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.CommunityOfExpertise }).generate(),
      input: params,
    });
  }

  static async update(params: CommunityOfExpertiseInput): Promise<CommunityOfExpertiseInterface> {
    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.CommunityOfExpertise, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(
    params: { id: string } & Partial<Omit<CommunityOfExpertiseInput, "id">>,
  ): Promise<CommunityOfExpertiseInterface> {
    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.CommunityOfExpertise, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { communityOfExpertiseId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.communityOfExpertiseId,
      }).generate(),
    });
  }

  /** `GET communities-of-expertise/directory` — every community, access filter off. */
  static async findDirectory(params: { search?: string } = {}): Promise<CommunityOfExpertiseInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.CommunityOfExpertise,
      childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.directory,
    });
    if (params.search) endpoint.addAdditionalParam("search", params.search);

    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  /** `POST communities-of-expertise/:id/access-requests`. */
  static async requestAccess(params: { id: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.accessRequests,
      }).generate(),
    });
  }

  /** `DELETE communities-of-expertise/:id/access-requests/:userId`. */
  static async rejectAccess(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.accessRequests,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `POST communities-of-expertise/:id/members/:userId` — approves a request, role `member`. */
  static async approveAccess(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.members,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `DELETE communities-of-expertise/:id/members/:userId`. */
  static async removeMember(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.members,
        childId: params.userId,
      }).generate(),
    });
  }

  /**
   * `PATCH communities-of-expertise/:id/members/:userId/role`.
   *
   * `EndpointCreator` stops at `childId`, so the trailing verb rides on it —
   * the endpoint is still built from the module meta, never hardcoded.
   */
  static async updateMemberRole(params: { id: string; userId: string; role: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.members,
        childId: `${params.userId}/${KNOWLEDGE_ENDPOINT_SEGMENTS.role}`,
      }).generate(),
      input: new CommunityOfExpertise().createRoleJsonApi({ id: params.id, role: params.role }),
      overridesJsonApiCreation: true,
    });
  }

  /** Adds a member and, when the role is not the default, sets it (C4 has no combined route). */
  static async addMember(params: { id: string; userId: string; role: string }): Promise<void> {
    await this.approveAccess({ id: params.id, userId: params.userId });
    await this.updateMemberRole(params);
  }

  /** `POST communities-of-expertise/:id/managers/:userId`. */
  static async addManager(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.managers,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `DELETE communities-of-expertise/:id/managers/:userId`. */
  static async removeManager(params: { id: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.managers,
        childId: params.userId,
      }).generate(),
    });
  }

  /** `PATCH communities-of-expertise/:id/translations`. */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<CommunityOfExpertiseInterface> {
    return this.callApi({
      type: KnowledgeModules.CommunityOfExpertise,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.CommunityOfExpertise,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new CommunityOfExpertise().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }
}
