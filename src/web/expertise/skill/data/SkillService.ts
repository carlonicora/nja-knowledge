import { KNOWLEDGE_ENDPOINT_SEGMENTS } from "../../../../shared/knowledge.endpoints";
import { AbstractService, HttpMethod, NextRef, PreviousRef } from "@carlonicora/nextjs-jsonapi/core";
import { EndpointCreator } from "@carlonicora/nextjs-jsonapi/core";
import { Skill } from "./Skill";
import { SkillInput, SkillInterface } from "./SkillInterface";
import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class SkillService extends AbstractService {
  static async findOne(params: { id: string }): Promise<SkillInterface> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.ExpertiseSkill, id: params.id });
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.ExpertiseSkill.inclusions.lists.fields);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.ExpertiseSkill.inclusions.lists.types);
    return this.callApi<SkillInterface>({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
    });
  }

  static async findMany(params: {
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<SkillInterface[]> {
    const endpoint = new EndpointCreator({ endpoint: KnowledgeModules.ExpertiseSkill });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.ExpertiseSkill.inclusions.lists.fields);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.ExpertiseSkill.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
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
  }): Promise<SkillInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: KnowledgeModules.Taxonomy,
      id: params.taxonomyId,
      childEndpoint: KnowledgeModules.ExpertiseSkill,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.ExpertiseSkill.inclusions.lists.fields);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.ExpertiseSkill.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }

  static async findManyByUser(params: {
    userId: string;
    search?: string;
    fetchAll?: boolean;
    next?: NextRef;
    prev?: PreviousRef;
  }): Promise<SkillInterface[]> {
    const endpoint = new EndpointCreator({
      endpoint: Modules.User,
      id: params.userId,
      childEndpoint: KnowledgeModules.ExpertiseSkill,
    });

    if (params.fetchAll) endpoint.addAdditionalParam("fetchAll", "true");
    if (params.search) endpoint.addAdditionalParam("search", params.search);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.fields)
      endpoint.limitToFields(KnowledgeModules.ExpertiseSkill.inclusions.lists.fields);
    if (KnowledgeModules.ExpertiseSkill.inclusions?.lists?.types)
      endpoint.limitToType(KnowledgeModules.ExpertiseSkill.inclusions.lists.types);

    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.GET,
      endpoint: endpoint.generate(),
      next: params.next,
    });
  }
  static async create(params: SkillInput): Promise<SkillInterface> {
    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.ExpertiseSkill }).generate(),
      input: params,
    });
  }

  static async update(params: SkillInput): Promise<SkillInterface> {
    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.PUT,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.ExpertiseSkill, id: params.id }).generate(),
      input: params,
    });
  }

  static async patch(params: { id: string } & Partial<Omit<SkillInput, "id">>): Promise<SkillInterface> {
    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.ExpertiseSkill, id: params.id }).generate(),
      input: params,
    });
  }

  static async delete(params: { skillId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({ endpoint: KnowledgeModules.ExpertiseSkill, id: params.skillId }).generate(),
    });
  }

  /** `POST expertise-skills/:id/users/:userId` — claims the skill at a proficiency. */
  static async claim(params: { skillId: string; userId: string; proficiency: string }): Promise<void> {
    await this.callApi({
      type: Modules.User,
      method: HttpMethod.POST,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.ExpertiseSkill,
        id: params.skillId,
        childEndpoint: Modules.User,
        childId: params.userId,
      }).generate(),
      input: new Skill().createClaimJsonApi({ userId: params.userId, proficiency: params.proficiency }),
      overridesJsonApiCreation: true,
      responseType: KnowledgeModules.ExpertiseSkill,
    });
  }

  /** `DELETE expertise-skills/:id/users/:userId`. */
  static async removeUser(params: { skillId: string; userId: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.DELETE,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.ExpertiseSkill,
        id: params.skillId,
        childEndpoint: Modules.User,
        childId: params.userId,
      }).generate(),
    });
  }

  /**
   * `PATCH expertise-skills/:id/users/:userId/proficiency`.
   *
   * `EndpointCreator` stops at `childId`, so the trailing verb rides on it —
   * the endpoint is still built from the module meta, never hardcoded.
   */
  static async updateProficiency(params: { skillId: string; userId: string; proficiency: string }): Promise<void> {
    await this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.ExpertiseSkill,
        id: params.skillId,
        childEndpoint: Modules.User,
        childId: `${params.userId}/proficiency`,
      }).generate(),
      input: new Skill().createProficiencyJsonApi({ id: params.skillId, proficiency: params.proficiency }),
      overridesJsonApiCreation: true,
    });
  }

  /** `PATCH expertise-skills/:id/translations`. */
  static async patchTranslations(params: {
    id: string;
    language: string;
    fields: Record<string, unknown>;
  }): Promise<SkillInterface> {
    return this.callApi({
      type: KnowledgeModules.ExpertiseSkill,
      method: HttpMethod.PATCH,
      endpoint: new EndpointCreator({
        endpoint: KnowledgeModules.ExpertiseSkill,
        id: params.id,
        childEndpoint: KNOWLEDGE_ENDPOINT_SEGMENTS.translations,
      }).generate(),
      input: new Skill().createTranslationJsonApi(params),
      overridesJsonApiCreation: true,
    });
  }
}
