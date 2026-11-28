import { parseBlockNoteAttribute } from "../../../common/data/jsonAttribute";
import { DiscussionRelationshipMeta, DiscussionReplyInput, DiscussionReplyInterface } from "./DiscussionReplyInterface";
import { DiscussionInterface } from "../../discussion/data/DiscussionInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { parseTranslationMap, stringifyTranslationMap } from "../../common/utils/translationMaps";
import { AbstractApiData, JsonApiHydratedDataInterface, Modules } from "@carlonicora/nextjs-jsonapi/core";
import { KnowledgeModules } from "../../../knowledge.registry";

export class DiscussionReply extends AbstractApiData implements DiscussionReplyInterface {
  private _content?: any;
  private _translation?: TranslationMap;
  private _discussion?: DiscussionInterface & DiscussionRelationshipMeta;
  private _author?: UserInterface;

  get content(): any {
    return this._content ?? [];
  }

  get translation(): TranslationMap {
    return this._translation ?? {};
  }

  // Hand-relaxed: a reply is rendered inside its discussion thread, where the discussion is not
  // included in the payload. A throwing getter would break the thread render, so it returns undefined.
  get discussion(): (DiscussionInterface & DiscussionRelationshipMeta) | undefined {
    return this._discussion;
  }

  get author(): UserInterface | undefined {
    return this._author;
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._content = parseBlockNoteAttribute(data.jsonApi.attributes.content);
    this._translation = parseTranslationMap(data.jsonApi.attributes.translation);

    this._discussion = this._readIncludedWithMeta<DiscussionInterface, DiscussionRelationshipMeta>(
      data,
      "discussion",
      KnowledgeModules.Discussion,
    ) as DiscussionInterface & DiscussionRelationshipMeta;
    this._author = this._readIncluded(data, "author", Modules.User) as UserInterface;

    return this;
  }

  createJsonApi(data: DiscussionReplyInput) {
    const response: any = {
      data: {
        type: KnowledgeModules.DiscussionReply.name,
        id: data.id,
        attributes: {},
        meta: {},
        relationships: {},
      },
      included: [],
    };

    if (data.content !== undefined) response.data.attributes.content = JSON.stringify(data.content);
    if (data.translation !== undefined)
      response.data.attributes.translation = stringifyTranslationMap(data.translation);

    if (data.discussionId) {
      response.data.relationships.discussion = {
        data: {
          type: KnowledgeModules.Discussion.name,
          id: data.discussionId,
        },
        ...(data.approvedReply !== undefined ? { meta: { approvedReply: data.approvedReply } } : {}),
      };
    }

    return response;
  }
}
