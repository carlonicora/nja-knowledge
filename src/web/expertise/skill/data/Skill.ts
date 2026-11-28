import {
  parseBlockNoteAttribute,
  parseTranslationAttribute,
  serialiseTranslationFields,
  stringifyTranslationAttribute,
} from "../../../common/data/jsonAttribute";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { SkillInput, SkillInterface, SkillUserMeta } from "./SkillInterface";
import { TaxonomyInterface } from "../../taxonomy/data/TaxonomyInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { AbstractApiData, JsonApiHydratedDataInterface, Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class Skill extends AbstractApiData implements SkillInterface {
  private _name?: string;
  private _description?: any;
  private _image?: string;
  private _translation?: TranslationMap;
  private _taxonomies?: TaxonomyInterface[];
  private _users?: (UserInterface & SkillUserMeta)[];

  get name(): string {
    return this._name ?? "";
  }

  get description(): any {
    return this._description ?? [];
  }

  get image(): string {
    return this._image ?? "";
  }

  get translation(): TranslationMap | undefined {
    return this._translation;
  }

  get taxonomies(): TaxonomyInterface[] {
    return this._taxonomies ?? [];
  }

  get users(): (UserInterface & SkillUserMeta)[] {
    return this._users ?? [];
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._name = data.jsonApi.attributes.name;
    this._description = parseBlockNoteAttribute(data.jsonApi.attributes.description);
    this._image = data.jsonApi.attributes.image;
    this._translation = parseTranslationAttribute(data.jsonApi.attributes.translation);

    this._taxonomies = this._readIncluded(data, "taxonomies", KnowledgeModules.Taxonomy) as TaxonomyInterface[];
    // HAS_SKILL carries `proficiency`, so the users come back through the meta reader.
    this._users = this._readIncludedWithMeta<UserInterface, SkillUserMeta>(
      data,
      "users",
      Modules.User,
    ) as (UserInterface & SkillUserMeta)[];

    return this;
  }

  createJsonApi(data: SkillInput) {
    const response: any = {
      data: {
        type: KnowledgeModules.ExpertiseSkill.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.description !== undefined) response.data.attributes.description = JSON.stringify(data.description);
    if (data.image !== undefined) response.data.attributes.image = data.image;
    if (data.translation !== undefined)
      response.data.attributes.translation = stringifyTranslationAttribute(data.translation);

    if (data.taxonomyIds && data.taxonomyIds.length > 0) {
      response.data.relationships.taxonomies = {
        data: data.taxonomyIds.map((id) => ({
          type: KnowledgeModules.Taxonomy.name,
          id,
        })),
      };
    }
    if (data.userIds && data.userIds.length > 0) {
      response.data.relationships.users = {
        data: data.userIds.map((id) => ({
          type: Modules.User.name,
          id,
        })),
      };
    }

    return response;
  }

  /** `PATCH expertise-skills/:id/translations` body. */
  createTranslationJsonApi(params: { id: string; language: string; fields: Record<string, unknown> }) {
    return {
      data: {
        type: KnowledgeModules.ExpertiseSkill.name,
        id: params.id,
        attributes: {
          language: params.language,
          fields: serialiseTranslationFields(params.fields),
        },
      },
    };
  }

  /** `POST expertise-skills/:id/users/:userId` body — the proficiency rides on the edge. */
  createClaimJsonApi(params: { userId: string; proficiency: string }) {
    return {
      data: {
        type: Modules.User.name,
        id: params.userId,
        meta: {
          proficiency: params.proficiency,
        },
      },
    };
  }

  /** `PATCH expertise-skills/:id/users/:userId/proficiency` body. */
  createProficiencyJsonApi(params: { id: string; proficiency: string }) {
    return {
      data: {
        type: KnowledgeModules.ExpertiseSkill.name,
        id: params.id,
        attributes: {
          proficiency: params.proficiency,
        },
      },
    };
  }
}
