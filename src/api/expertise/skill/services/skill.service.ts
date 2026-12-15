import {
  AbstractService,
  AuditService,
  JsonApiDTOData,
  JsonApiDTORelationshipItem,
  JsonApiService,
  userMeta,
  JsonApiSingleDocument,
} from "@carlonicora/nestjs-neo4jsonapi";
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { mergeTranslations, preserveTranslations } from "../../../common/translation.merge";
import { Skill, SkillDescriptor } from "../entities/skill";
import { SkillRepository } from "../repositories/skill.repository";

/** Wire keys the taxonomy relationship may arrive under (`dtoKey` first, singular tolerated). */
const TAXONOMY_KEYS = ["taxonomies", "taxonomy"];

@Injectable()
export class SkillService extends AbstractService<Skill, typeof SkillDescriptor.relationships> {
  protected readonly descriptor = SkillDescriptor;

  constructor(
    jsonApiService: JsonApiService,
    private readonly skillRepository: SkillRepository,
    clsService: ClsService,
    auditService: AuditService,
  ) {
    super(jsonApiService, skillRepository, clsService, SkillDescriptor.model, auditService);
  }

  // Inherited methods:
  // - find, findById, create, put, patch, delete
  // - findByRelated

  /** A skill is composed by at least one taxonomy, and only a manager of one of those communities may create it. */
  async createFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const taxonomyIds = this.relationshipIds(params.data, TAXONOMY_KEYS);
    if (taxonomyIds.length === 0) throw new BadRequestException("A skill is composed by at least one taxonomy");

    await this.assertManagesAnyTaxonomyCommunity({ taxonomyIds });

    return super.createFromDTO(params);
  }

  async putFromDTO(params: { data: JsonApiDTOData; included?: unknown[] }): Promise<JsonApiSingleDocument> {
    const taxonomyIds = this.relationshipIds(params.data, TAXONOMY_KEYS);
    if (taxonomyIds.length === 0) throw new BadRequestException("A skill is composed by at least one taxonomy");

    await this.assertManagesAnyTaxonomyCommunity({ taxonomyIds });

    params.data.attributes = preserveTranslations(
      params.data.attributes,
      await this.skillRepository.findById({ id: params.data.id }),
    );
    return super.putFromDTO(params);
  }

  /**
   * PATCH mirrors PUT when the body carries the taxonomies (at least one, and the caller manages one
   * of their communities). Without them, the caller must manage the skill's current taxonomies, as on delete.
   */
  async patchFromDTO(params: { data: JsonApiDTOData }): Promise<JsonApiSingleDocument> {
    if (TAXONOMY_KEYS.some((key) => params.data.relationships?.[key] !== undefined)) {
      const taxonomyIds = this.relationshipIds(params.data, TAXONOMY_KEYS);
      if (taxonomyIds.length === 0) throw new BadRequestException("A skill is composed by at least one taxonomy");
      await this.assertManagesAnyTaxonomyCommunity({ taxonomyIds });
    } else {
      await this.assertManagesSkill({ id: params.data.id });
    }

    params.data.attributes = preserveTranslations(
      params.data.attributes,
      await this.skillRepository.findById({ id: params.data.id }),
    );
    return super.patchFromDTO(params);
  }

  /**
   * Attach a user to the skill at a proficiency (HAS_SKILL edge property).
   *
   * SKL-02: a self-claim stays open to everyone. Claiming on someone else's
   * behalf is a manager act, so it needs management of one of the communities
   * behind the skill's current taxonomies.
   */
  async claim(params: { id: string; userId?: string; proficiency?: string }): Promise<JsonApiSingleDocument> {
    const userId = params.userId ?? this.clsService.get("userId");
    if (!userId) throw new ForbiddenException();
    if (!params.proficiency) throw new BadRequestException("A claimed skill needs a proficiency");

    if (userId !== this.clsService.get("userId")) await this.assertManagesSkill({ id: params.id });

    return this.addToRelationshipFromDTO({
      id: params.id,
      relationship: SkillDescriptor.relationshipKeys.user,
      data: { id: userId, type: userMeta.endpoint, meta: { proficiency: params.proficiency } },
    });
  }

  /** Delete — manager of one of the skill's taxonomy communities only. */
  async delete(params: { id: string }): Promise<void> {
    await this.assertManagesSkill(params);
    return super.delete(params);
  }

  /**
   * The taxonomies a skill is COMPOSED_BY define who owns it, so retagging it is
   * a manager act. The `user` relationship (HAS_SKILL claims) follows SKL-02:
   * a caller may add or remove their OWN claim; touching anyone else's claim
   * (the batch `users` routes, `removeUser`) is a manager act too.
   */
  async addToRelationshipFromDTO(params: {
    id: string;
    relationship: keyof typeof SkillDescriptor.relationships & string;
    data: JsonApiDTORelationshipItem | JsonApiDTORelationshipItem[];
  }): Promise<JsonApiSingleDocument> {
    await this.assertMayChangeRelationship(params);
    return super.addToRelationshipFromDTO(params);
  }

  async removeFromRelationshipFromDTO(params: {
    id: string;
    relationship: keyof typeof SkillDescriptor.relationships & string;
    data: { id: string; type: string }[];
  }): Promise<JsonApiSingleDocument> {
    await this.assertMayChangeRelationship(params);
    return super.removeFromRelationshipFromDTO(params);
  }

  /** Taxonomy edges: manager only. User edges: the caller's own claim, or a manager. */
  private async assertMayChangeRelationship(params: {
    id: string;
    relationship: string;
    data: { id: string } | { id: string }[];
  }): Promise<void> {
    if (params.relationship === SkillDescriptor.relationshipKeys.taxonomy) {
      await this.assertManagesSkill({ id: params.id });
      return;
    }

    if (params.relationship === SkillDescriptor.relationshipKeys.user) {
      const currentUserId = this.clsService.get("userId");
      if (!currentUserId) throw new ForbiddenException();
      const items = Array.isArray(params.data) ? params.data : [params.data];
      if (items.some((item) => item?.id !== currentUserId)) await this.assertManagesSkill({ id: params.id });
    }
  }

  /** Change an existing claim's proficiency. Allowed to the holder, or to a manager of any taxonomy community. */
  async updateProficiency(params: { id: string; userId: string; proficiency: string }): Promise<void> {
    if (this.clsService.get("userId") !== params.userId) {
      const current = await this.skillRepository.findById({ id: params.id });
      if (!current) throw new NotFoundException();
      await this.assertManagesAnyTaxonomyCommunity({ taxonomyIds: (current.taxonomy ?? []).map((t) => t.id) });
    }

    await this.skillRepository.updateProficiency(params);
  }

  /** Merge one language into the stored `translation` JSON string. */
  async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<JsonApiSingleDocument> {
    const current = await this.skillRepository.findById({ id: params.id });
    if (!current) throw new NotFoundException();

    await this.assertManagesAnyTaxonomyCommunity({ taxonomyIds: (current.taxonomy ?? []).map((t) => t.id) });

    const { translation } = mergeTranslations(current, params.language, params.fields);
    await this.skillRepository.patchTranslations({ id: params.id, translation });

    return this.findById({ id: params.id });
  }

  /** Guard against the skill's CURRENT taxonomies: a manager of any of their communities may act on it. */
  private async assertManagesSkill(params: { id: string }): Promise<void> {
    const current = await this.skillRepository.findById({ id: params.id });
    if (!current) throw new NotFoundException();
    await this.assertManagesAnyTaxonomyCommunity({ taxonomyIds: (current.taxonomy ?? []).map((t) => t.id) });
  }

  private async assertManagesAnyTaxonomyCommunity(params: { taxonomyIds: string[] }): Promise<void> {
    if (!(await this.skillRepository.managesAnyTaxonomyCommunity({ taxonomyIds: params.taxonomyIds })))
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
