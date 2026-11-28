import { Injectable } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import {
  AbstractService,
  Content,
  ContentDescriptor,
  getContentModel,
  JsonApiListDocument,
  JsonApiPaginator,
  JsonApiService,
} from "@carlonicora/nestjs-neo4jsonapi";
import { ContentExtensionRepository } from "../repositories/content-extension.repository";

/**
 * Sort fields a content list accepts beyond `createdAt` / `updatedAt` (which `parseSort` always
 * accepts). `ContentDescriptor` marks no field `sortable`, so `name` is admitted here; any other
 * field is a 400.
 */
const CONTENT_EXTRA_SORTABLE = ["name"] as const;

/**
 * The Content view's lists. The responses are built with `getContentModel()`, the configured
 * model `ContentModule.forRoot()` registers at runtime (extension relationships, meta fields);
 * `ContentDescriptor.model` is only the base class's construction-time default.
 */
@Injectable()
export class ContentExtensionService extends AbstractService<Content, typeof ContentDescriptor.relationships> {
  protected readonly descriptor = ContentDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly contentExtensionRepository: ContentExtensionRepository,
    clsService: ClsService,
  ) {
    super(jsonApiService, contentExtensionRepository, clsService, ContentDescriptor.model);
  }

  async findByTaxonomy(params: {
    taxonomyId: string;
    query: any;
    term?: string;
    fetchAll?: boolean;
    sort?: string;
  }): Promise<JsonApiListDocument> {
    const orderByFields = this.parseSort(params.sort, CONTENT_EXTRA_SORTABLE);
    const paginator = new JsonApiPaginator(params.query);
    const data = await this.contentExtensionRepository.findByTaxonomy({
      taxonomyId: params.taxonomyId,
      term: params.term,
      orderByFields,
      fetchAll: params.fetchAll,
      cursor: paginator.generateCursor(),
    });
    return this.jsonApiService.buildList(getContentModel(), data, paginator);
  }

  async findForUserFeed(params: { query: any; fetchAll?: boolean }): Promise<JsonApiListDocument> {
    const paginator = new JsonApiPaginator(params.query);
    const data = await this.contentExtensionRepository.findForUserFeed({
      fetchAll: params.fetchAll,
      cursor: paginator.generateCursor(),
    });
    return this.jsonApiService.buildList(getContentModel(), data, paginator);
  }
}
