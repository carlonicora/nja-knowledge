import {
  parseBlockNoteAttribute,
  parseTranslationAttribute,
  serialiseTranslationFields,
  stringifyTranslationAttribute,
} from "../../../common/data/jsonAttribute";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { TaxonomyInput, TaxonomyInterface } from "./TaxonomyInterface";
import { CommunityOfExpertiseInterface } from "../../community-of-expertise/data/CommunityOfExpertiseInterface";
import { AbstractApiData, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class Taxonomy extends AbstractApiData implements TaxonomyInterface {
  private _name?: string;
  private _description?: any;
  private _translation?: TranslationMap;
  private _parent?: TaxonomyInterface;
  private _communityOfExpertise?: CommunityOfExpertiseInterface;

  get name(): string {
    return this._name ?? "";
  }

  get description(): any {
    return this._description ?? [];
  }

  get translation(): TranslationMap | undefined {
    return this._translation;
  }

  get parent(): TaxonomyInterface | undefined {
    return this._parent;
  }

  get communityOfExpertise(): CommunityOfExpertiseInterface {
    if (this._communityOfExpertise === undefined)
      throw new Error("JsonApi error: taxonomy communityOfExpertise is missing");
    return this._communityOfExpertise;
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._name = data.jsonApi.attributes.name;
    this._description = parseBlockNoteAttribute(data.jsonApi.attributes.description);
    this._translation = parseTranslationAttribute(data.jsonApi.attributes.translation);

    this._parent = this._readIncluded(data, "parent", KnowledgeModules.Taxonomy) as TaxonomyInterface | undefined;
    this._communityOfExpertise = this._readIncluded(
      data,
      "communityofexpertise",
      KnowledgeModules.CommunityOfExpertise,
    ) as CommunityOfExpertiseInterface;

    return this;
  }

  createJsonApi(data: TaxonomyInput) {
    const response: any = {
      data: {
        type: KnowledgeModules.Taxonomy.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.description !== undefined) response.data.attributes.description = JSON.stringify(data.description);
    if (data.translation !== undefined)
      response.data.attributes.translation = stringifyTranslationAttribute(data.translation);

    if (data.parentId) {
      response.data.relationships.parent = {
        data: {
          type: KnowledgeModules.Taxonomy.name,
          id: data.parentId,
        },
      };
    }
    if (data.communityOfExpertiseId) {
      response.data.relationships.communityofexpertise = {
        data: {
          type: KnowledgeModules.CommunityOfExpertise.name,
          id: data.communityOfExpertiseId,
        },
      };
    }

    return response;
  }

  /** `PATCH taxonomies/:id/translations` body. */
  createTranslationJsonApi(params: { id: string; language: string; fields: Record<string, unknown> }) {
    return {
      data: {
        type: KnowledgeModules.Taxonomy.name,
        id: params.id,
        attributes: {
          language: params.language,
          fields: serialiseTranslationFields(params.fields),
        },
      },
    };
  }
}
