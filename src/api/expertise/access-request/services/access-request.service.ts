import {
  AbstractService,
  JsonApiListDocument,
  JsonApiPaginator,
  JsonApiService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { AccessRequest, AccessRequestDescriptor } from "../entities/access-request";
import { AccessRequestRepository } from "../repositories/access-request.repository";

@Injectable()
export class AccessRequestService extends AbstractService<AccessRequest, typeof AccessRequestDescriptor.relationships> {
  protected readonly descriptor = AccessRequestDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly accessRequestRepository: AccessRequestRepository,
    clsService: ClsService,
  ) {
    super(jsonApiService, accessRequestRepository, clsService, AccessRequestDescriptor.model);
  }

  /** The current user's manager inbox: every pending cluster and community request they can act on. */
  async findPending(params: { query: any }): Promise<JsonApiListDocument> {
    const paginator = new JsonApiPaginator(params.query);
    const data = await this.accessRequestRepository.findPendingForManager({
      cursor: paginator.generateCursor(),
    });
    return this.jsonApiService.buildList(this.model, data, paginator);
  }
}
