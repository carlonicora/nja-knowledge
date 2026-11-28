import { parseBlockNoteAttribute, serialiseTranslationFields } from "../../../common/data/jsonAttribute";
import { DiscussionInput, DiscussionInterface } from "./DiscussionInterface";
import { CommunityOfExpertiseInterface } from "../../../expertise/community-of-expertise/data/CommunityOfExpertiseInterface";
import { TaxonomyInterface } from "../../../expertise/taxonomy/data/TaxonomyInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ArticleInterface } from "../../article/data/ArticleInterface";
import {
  BlockNoteTranslationMap,
  ScalarTranslationMap,
  TranslationMap,
} from "../../../common/i18n/translationResolver";
import {
  parseBlockNoteTranslationMap,
  parseScalarTranslationMap,
  parseTranslationMap,
  stringifyBlockNoteTranslationMap,
  stringifyScalarTranslationMap,
  stringifyTranslationMap,
} from "../../common/utils/translationMaps";
import { AbstractApiData, JsonApiHydratedDataInterface, Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class Discussion extends AbstractApiData implements DiscussionInterface {
  private _name?: string;
  private _content?: any;
  private _abstract?: any;
  private _tldr?: string;
  private _aiStatus?: string;
  private _language?: string;
  private _status?: string;
  private _translation?: TranslationMap;
  private _abstractTranslation?: BlockNoteTranslationMap;
  private _tldrTranslation?: ScalarTranslationMap;
  private _communityOfExpertise?: CommunityOfExpertiseInterface;
  private _taxonomies?: TaxonomyInterface[];
  private _author?: UserInterface;
  private _article?: ArticleInterface;

  get name(): string {
    return this._name ?? "";
  }

  get content(): any {
    return this._content ?? [];
  }

  get abstract(): any {
    return this._abstract ?? [];
  }

  get tldr(): string {
    return this._tldr ?? "";
  }

  get aiStatus(): string {
    return this._aiStatus ?? "";
  }

  get language(): string {
    return this._language ?? "";
  }

  get status(): string {
    return this._status ?? "";
  }

  get translation(): TranslationMap {
    return this._translation ?? {};
  }

  get abstractTranslation(): BlockNoteTranslationMap {
    return this._abstractTranslation ?? {};
  }

  get tldrTranslation(): ScalarTranslationMap {
    return this._tldrTranslation ?? {};
  }

  get communityOfExpertise(): CommunityOfExpertiseInterface {
    if (this._communityOfExpertise === undefined)
      throw new Error("JsonApi error: discussion communityOfExpertise is missing");
    return this._communityOfExpertise;
  }

  get taxonomies(): TaxonomyInterface[] {
    return this._taxonomies ?? [];
  }

  // Hand-relaxed: the author is only included when the payload asks for it (list cells do
  // not always), and a throwing getter would take the whole table down with it.
  get author(): UserInterface | undefined {
    return this._author;
  }

  get article(): ArticleInterface | undefined {
    return this._article;
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._name = data.jsonApi.attributes.name;
    this._content = parseBlockNoteAttribute(data.jsonApi.attributes.content);
    this._abstract = parseBlockNoteAttribute(data.jsonApi.attributes.abstract);
    this._tldr = data.jsonApi.attributes.tldr;
    this._aiStatus = data.jsonApi.attributes.aiStatus;
    this._language = data.jsonApi.attributes.language;
    this._status = data.jsonApi.attributes.status;
    this._translation = parseTranslationMap(data.jsonApi.attributes.translation);
    this._abstractTranslation = parseBlockNoteTranslationMap(data.jsonApi.attributes.abstractTranslation);
    this._tldrTranslation = parseScalarTranslationMap(data.jsonApi.attributes.tldrTranslation);

    this._communityOfExpertise = this._readIncluded(
      data,
      "communityofexpertise",
      KnowledgeModules.CommunityOfExpertise,
    ) as CommunityOfExpertiseInterface;
    this._taxonomies = this._readIncluded(data, "taxonomies", KnowledgeModules.Taxonomy) as TaxonomyInterface[];
    this._author = this._readIncluded(data, "author", Modules.User) as UserInterface;
    this._article = this._readIncluded(data, "article", KnowledgeModules.Article) as ArticleInterface | undefined;

    return this;
  }

  createJsonApi(data: DiscussionInput) {
    const response: any = {
      data: {
        type: KnowledgeModules.Discussion.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.name !== undefined) response.data.attributes.name = data.name;
    if (data.content !== undefined) response.data.attributes.content = JSON.stringify(data.content);
    if (data.abstract !== undefined) response.data.attributes.abstract = JSON.stringify(data.abstract);
    if (data.tldr !== undefined) response.data.attributes.tldr = data.tldr;
    if (data.language !== undefined) response.data.attributes.language = data.language;
    if (data.status !== undefined) response.data.attributes.status = data.status;
    if (data.translation !== undefined)
      response.data.attributes.translation = stringifyTranslationMap(data.translation);
    if (data.abstractTranslation !== undefined)
      response.data.attributes.abstractTranslation = stringifyBlockNoteTranslationMap(data.abstractTranslation);
    if (data.tldrTranslation !== undefined)
      response.data.attributes.tldrTranslation = stringifyScalarTranslationMap(data.tldrTranslation);

    if (data.communityOfExpertiseId) {
      response.data.relationships.communityofexpertise = {
        data: {
          type: KnowledgeModules.CommunityOfExpertise.name,
          id: data.communityOfExpertiseId,
        },
      };
    }
    if (data.taxonomyIds && data.taxonomyIds.length > 0) {
      response.data.relationships.taxonomies = {
        data: data.taxonomyIds.map((id) => ({
          type: KnowledgeModules.Taxonomy.name,
          id,
        })),
      };
    }
    if (data.articleId) {
      response.data.relationships.article = {
        data: {
          type: KnowledgeModules.Article.name,
          id: data.articleId,
        },
      };
    }

    return response;
  }

  /**
   * Body of `PATCH discussions/:id/translations` (C4). `_id` on AbstractApiData is protected with
   * no setter, so the id travels as a parameter — the same shape as `createAddPhotoJsonApi`
   * in `references/frontend/01-models.md`.
   */
  createTranslationJsonApi(params: { id: string; language: string; fields: Record<string, unknown> }) {
    return {
      data: {
        type: KnowledgeModules.Discussion.name,
        id: params.id,
        attributes: {
          language: params.language,
          fields: serialiseTranslationFields(params.fields),
        },
      },
    };
  }
}
