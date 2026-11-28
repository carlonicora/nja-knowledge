import {
  parseBlockNoteAttribute,
  parseTranslationAttribute,
  serialiseTranslationFields,
  stringifyTranslationAttribute,
} from "../../../common/data/jsonAttribute";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { ClusterInput, ClusterInterface } from "./ClusterInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { AbstractApiData, JsonApiHydratedDataInterface, Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class Cluster extends AbstractApiData implements ClusterInterface {
  private _name?: string;
  private _description?: any;
  private _isGlobal?: boolean;
  private _translation?: TranslationMap;
  private _parent?: ClusterInterface;
  private _members?: UserInterface[];
  private _managers?: UserInterface[];
  private _requesters?: UserInterface[];

  get name(): string {
    return this._name ?? "";
  }

  get description(): any {
    return this._description ?? [];
  }

  get isGlobal(): boolean {
    return this._isGlobal ?? false;
  }

  get translation(): TranslationMap | undefined {
    return this._translation;
  }

  get parent(): ClusterInterface | undefined {
    return this._parent;
  }

  get members(): UserInterface[] {
    return this._members ?? [];
  }

  get managers(): UserInterface[] {
    return this._managers ?? [];
  }

  get requesters(): UserInterface[] {
    return this._requesters ?? [];
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._name = data.jsonApi.attributes.name;
    this._description = parseBlockNoteAttribute(data.jsonApi.attributes.description);
    this._isGlobal = data.jsonApi.attributes.isGlobal;
    this._translation = parseTranslationAttribute(data.jsonApi.attributes.translation);

    this._parent = this._readIncluded(data, "parent", KnowledgeModules.Cluster) as ClusterInterface | undefined;
    this._members = this._readIncluded(data, "members", Modules.User) as UserInterface[];
    this._managers = this._readIncluded(data, "managers", Modules.User) as UserInterface[];
    this._requesters = this._readIncluded(data, "requesters", Modules.User) as UserInterface[];

    return this;
  }

  createJsonApi(data: ClusterInput) {
    const response: any = {
      data: {
        type: KnowledgeModules.Cluster.name,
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
          type: KnowledgeModules.Cluster.name,
          id: data.parentId,
        },
      };
    }
    if (data.memberIds && data.memberIds.length > 0) {
      response.data.relationships.members = {
        data: data.memberIds.map((id) => ({
          type: Modules.User.name,
          id,
        })),
      };
    }
    if (data.managerIds && data.managerIds.length > 0) {
      response.data.relationships.managers = {
        data: data.managerIds.map((id) => ({
          type: Modules.User.name,
          id,
        })),
      };
    }
    if (data.requesterIds && data.requesterIds.length > 0) {
      response.data.relationships.requesters = {
        data: data.requesterIds.map((id) => ({
          type: Modules.User.name,
          id,
        })),
      };
    }

    return response;
  }

  /**
   * `PATCH clusters/:id/translations` body. `_id` on AbstractApiData is protected
   * with no setter, so the id travels as a parameter — same shape as the
   * framework's `createAddPhotoJsonApi`.
   */
  createTranslationJsonApi(params: { id: string; language: string; fields: Record<string, unknown> }) {
    return {
      data: {
        type: KnowledgeModules.Cluster.name,
        id: params.id,
        attributes: {
          language: params.language,
          fields: serialiseTranslationFields(params.fields),
        },
      },
    };
  }
}
