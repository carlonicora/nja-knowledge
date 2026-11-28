import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { DocumentInput, DocumentInterface } from "./DocumentInterface";
import { Document } from "./Document";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class DocumentService extends AbstractService {
  static async findOne(params: { id: string }): Promise<DocumentInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Document, id: params.id });
    if (KnowledgeModules.Document.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Document.inclusions.lists.fields);
    if (KnowledgeModules.Document.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Document.inclusions.lists.types);
    return this.callApi<DocumentInterface>({
      type: KnowledgeModules.Document,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<DocumentInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.Document });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Document.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Document.inclusions.lists.fields);
    if (KnowledgeModules.Document.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Document.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Document,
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
  }): Promise<DocumentInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.CommunityOfExpertise,
      id: params.communityOfExpertiseId,
      childEndpoint: KnowledgeModules.Document,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Document.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Document.inclusions.lists.fields);
    if (KnowledgeModules.Document.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Document.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Document,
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
  }): Promise<DocumentInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Taxonomy,
      id: params.taxonomyId,
      childEndpoint: KnowledgeModules.Document,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Document.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Document.inclusions.lists.fields);
    if (KnowledgeModules.Document.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Document.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Document,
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
  }): Promise<DocumentInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.authorId,
      childEndpoint: KnowledgeModules.Document,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Document.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Document.inclusions.lists.fields);
    if (KnowledgeModules.Document.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Document.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Document,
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
  }): Promise<DocumentInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.editorId,
      childEndpoint: `edited-${KnowledgeModules.Document.name}`,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.Document.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.Document.inclusions.lists.fields);
    if (KnowledgeModules.Document.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.Document.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: DocumentInput): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Document }).generate(),
      input: params,
    });
  }

  static async update(params: DocumentInput): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Document, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<DocumentInput, "id">>): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Document, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { documentId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.Document, id: params.documentId }).generate(),
    });
  }

  /**
   * Editorial workflow (C4 / spec §5.2). The API enforces who may act; a caller without the
   * right gets a 403 that the UI surfaces as a toast.
   */
  static async propose(params: { id: string }): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Document,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.propose,
      }).generate(),
    });
  }

  static async approve(params: { id: string }): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Document,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.approve,
      }).generate(),
    });
  }

  static async reject(params: { id: string }): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Document,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.reject,
      }).generate(),
    });
  }

  /** `PATCH documents/:id/translations` — body built by the model, never by hand (C9). */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<DocumentInterface> {
    return this.callApi({
      type: KnowledgeModules.Document,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.Document,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new Document().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }
}
