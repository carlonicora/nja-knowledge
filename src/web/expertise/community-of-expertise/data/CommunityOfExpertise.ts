import {
  parseBlockNoteAttribute,
  parseTranslationAttribute,
  serialiseTranslationFields,
  stringifyTranslationAttribute,
} from "../../../common/data/jsonAttribute";
import {
  CommunityMemberMeta,
  CommunityOfExpertiseInput,
  CommunityOfExpertiseInterface,
} from "./CommunityOfExpertiseInterface";
import { ClusterInterface } from "../../cluster/data/ClusterInterface";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { AbstractApiData, JsonApiHydratedDataInterface, Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class CommunityOfExpertise extends AbstractApiData implements CommunityOfExpertiseInterface {
  private _name?: string;
  private _description?: any;
  private _image?: string;
  private _translation?: TranslationMap;
  private _cluster?: ClusterInterface;
  private _parent?: CommunityOfExpertiseInterface;
  private _members?: (UserInterface & CommunityMemberMeta)[];
  private _managers?: UserInterface[];
  private _requesters?: UserInterface[];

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

  get cluster(): ClusterInterface {
    if (this._cluster === undefined) throw new Error("JsonApi error: communityOfExpertise cluster is missing");
    return this._cluster;
  }

  get parent(): CommunityOfExpertiseInterface | undefined {
    return this._parent;
  }

  get members(): (UserInterface & CommunityMemberMeta)[] {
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
    this._image = data.jsonApi.attributes.image;
    this._translation = parseTranslationAttribute(data.jsonApi.attributes.translation);

    this._cluster = this._readIncluded(data, "cluster", KnowledgeModules.Cluster) as ClusterInterface;
    this._parent = this._readIncluded(data, "parent", KnowledgeModules.CommunityOfExpertise) as
      CommunityOfExpertiseInterface | undefined;
    // HAS_EXPERTISE carries `role`, so the members come back through the meta reader.
    this._members = this._readIncludedWithMeta<UserInterface, CommunityMemberMeta>(
      data,
      "members",
      Modules.User,
    ) as (UserInterface & CommunityMemberMeta)[];
    this._managers = this._readIncluded(data, "managers", Modules.User) as UserInterface[];
    this._requesters = this._readIncluded(data, "requesters", Modules.User) as UserInterface[];

    return this;
  }

  createJsonApi(data: CommunityOfExpertiseInput) {
    const response: any = {
      data: {
        type: KnowledgeModules.CommunityOfExpertise.name,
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

    if (data.clusterId) {
      response.data.relationships.cluster = {
        data: {
          type: KnowledgeModules.Cluster.name,
          id: data.clusterId,
        },
      };
    }
    if (data.parentId) {
      response.data.relationships.parent = {
        data: {
          type: KnowledgeModules.CommunityOfExpertise.name,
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

  /** `PATCH communities-of-expertise/:id/translations` body. */
  createTranslationJsonApi(params: { id: string; language: string; fields: Record<string, unknown> }) {
    return {
      data: {
        type: KnowledgeModules.CommunityOfExpertise.name,
        id: params.id,
        attributes: {
          language: params.language,
          fields: serialiseTranslationFields(params.fields),
        },
      },
    };
  }

  /** `PATCH communities-of-expertise/:id/members/:userId/role` body. */
  createRoleJsonApi(params: { id: string; role: string }) {
    return {
      data: {
        type: KnowledgeModules.CommunityOfExpertise.name,
        id: params.id,
        attributes: {
          role: params.role,
        },
      },
    };
  }
}
