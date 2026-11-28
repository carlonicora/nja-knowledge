import { AccessRequestInterface } from "./AccessRequestInterface";
import { AbstractService, EndpointCreator, HttpMethod, NextRef } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class AccessRequestService extends AbstractService {
  /** `GET access-requests` — every pending request on a cluster or community the user manages. */
  static async findMany(
    params: { search?: string; fetchAll?: boolean; next?: NextRef } = {},
  ): Promise<AccessRequestInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.AccessRequest });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);

    return this.callApi({
      type: KnowledgeModules.AccessRequest,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
}
