import {
  AbstractService,
  AuditService,
  JsonApiDTOData,
  JsonApiService,
  JsonApiSingleDocument,
} from "@carlonicora/nestjs-neo4jsonapi";
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { mergeTranslations, preserveTranslations } from "../../../common/translation.merge";
import { Taxonomy, TaxonomyDescriptor } from "../entities/taxonomy";
import { TaxonomyRepository } from "../repositories/taxonomy.repository";

/** Wire keys the CoE relationship may arrive under (`dtoKey` first, camelCase tolerated). */
const COMMUNITY_OF_EXPERTISE_KEYS = ["communityofexpertise", "communityOfExpertise"];
const PARENT_KEYS = ["parent"];

@Injectable()
export class TaxonomyService extends AbstractService<Taxonomy, typeof TaxonomyDescriptor.relationships> {
  protected readonly descriptor = TaxonomyDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly taxonomyRepository: TaxonomyRepository,
    clsService: ClsService,
    auditService: AuditService,
  ) {
    super(jsonApiService, taxonomyRepository, clsService, TaxonomyDescriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch
  // - findByRelated

  /**
   * A taxonomy always relates to exactly one community of expertise, and only a
   * manager of that community may create it. A taxonomy tree has two levels, so
   * the proposed parent must itself be a root.
   */
  async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const [communityOfExpertiseId] = this.relationshipIds(params.data, COMMUNITY_OF_EXPERTISE_KEYS);
    if (!communityOfExpertiseId) throw new BadRequestException("A taxonomy relates to one community of expertise");

    await this.assertManagesCommunity({ communityOfExpertiseId });

    const [parentId] = this.relationshipIds(params.data, PARENT_KEYS);
    await this.assertParentInCompany({ parentId });
    if (parentId && (await this.taxonomyRepository.hasParent({ id: parentId })))
      throw new BadRequestException("A taxonomy tree has two levels: a child cannot be a parent");

    return super.createFromDTO(params);
  }

  async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const current = await this.taxonomyRepository.findById({ id: params.data.id });
    if (!current) throw new NotFoundException();

    await this.assertManagesCommunity({ communityOfExpertiseId: current.communityOfExpertise?.id });

    // Moving a taxonomy to another community hands its content and skills to that community's
    // managers, so the caller must manage the destination community too, exactly as on create.
    const [communityOfExpertiseId] = this.relationshipIds(params.data, COMMUNITY_OF_EXPERTISE_KEYS);
    if (communityOfExpertiseId && communityOfExpertiseId !== current.communityOfExpertise?.id)
      await this.assertManagesCommunity({ communityOfExpertiseId });

    const [parentId] = this.relationshipIds(params.data, PARENT_KEYS);
    await this.assertParentInCompany({ parentId });
    if (parentId && (await this.taxonomyRepository.hasChildren({ id: params.data.id })))
      throw new BadRequestException("A taxonomy with children cannot be given a parent");
    if (parentId && (await this.taxonomyRepository.hasParent({ id: parentId })))
      throw new BadRequestException("A taxonomy tree has two levels: a child cannot be a parent");

    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.putFromDTO(params);
  }

  /** PATCH mirrors PUT; the move and parent checks act only when the body carries those relationships. */
  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    const current = await this.taxonomyRepository.findById({ id: params.data.id });
    if (!current) throw new NotFoundException();

    await this.assertManagesCommunity({ communityOfExpertiseId: current.communityOfExpertise?.id });

    const [communityOfExpertiseId] = this.relationshipIds(params.data, COMMUNITY_OF_EXPERTISE_KEYS);
    if (communityOfExpertiseId && communityOfExpertiseId !== current.communityOfExpertise?.id)
      await this.assertManagesCommunity({ communityOfExpertiseId });

    const [parentId] = this.relationshipIds(params.data, PARENT_KEYS);
    await this.assertParentInCompany({ parentId });
    if (parentId && (await this.taxonomyRepository.hasChildren({ id: params.data.id })))
      throw new BadRequestException("A taxonomy with children cannot be given a parent");
    if (parentId && (await this.taxonomyRepository.hasParent({ id: parentId })))
      throw new BadRequestException("A taxonomy tree has two levels: a child cannot be a parent");

    params.data.attributes = preserveTranslations(params.data.attributes, current);
    return super.patchFromDTO(params);
  }

  async delete(params: { id: string }): Promise<void> {
    const current = await this.taxonomyRepository.findById({ id: params.id });
    if (!current) throw new NotFoundException();

    await this.assertManagesCommunity({ communityOfExpertiseId: current.communityOfExpertise?.id });

    return super.delete(params);
  }

  /** Merge one language into the stored `translation` JSON string. */
  async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<JsonApiSingleDocument> {
    const current = await this.taxonomyRepository.findById({ id: params.id });
    if (!current) throw new NotFoundException();

    await this.assertManagesCommunity({ communityOfExpertiseId: current.communityOfExpertise?.id });

    const { translation } = mergeTranslations(current, params.language, params.fields);
    await this.taxonomyRepository.patchTranslations({ id: params.id, translation });

    return this.findById({ id: params.id });
  }

  /** A parent id from the body must name a taxonomy of the caller's company (400 otherwise). */
  private async assertParentInCompany(params: { parentId?: string }): Promise<void> {
    if (params.parentId && !(await this.taxonomyRepository.isInCompany({ id: params.parentId })))
      throw new BadRequestException("The parent taxonomy does not exist");
  }

  private async assertManagesCommunity(params: { communityOfExpertiseId?: string }): Promise<void> {
    if (!params.communityOfExpertiseId) throw new ForbiddenException();
    if (!(await this.taxonomyRepository.managesCommunity({ communityOfExpertiseId: params.communityOfExpertiseId })))
      throw new ForbiddenException();
  }

  /** Ids of a JSON:API relationship, tolerating to-one, to-many and the alternate wire key. */
  private relationshipIds(data: JsonApiDTOData, keys: string[]): string[] {
    for (const key of keys) {
      const relationship = data.relationships?.[key]?.data;
      if (!relationship) continue;
      const items = Array.isArray(relationship) ? relationship : [relationship];
      const ids = items.map((item) => item?.id).filter((id): id is string => !!id);
      if (ids.length) return ids;
    }
    return [];
  }
}
