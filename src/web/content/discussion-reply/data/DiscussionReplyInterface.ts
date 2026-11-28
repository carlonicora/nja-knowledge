import { DiscussionInterface } from "../../discussion/data/DiscussionInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export interface DiscussionRelationshipMeta {
  approvedReply?: boolean;
}

export type DiscussionReplyInput = {
  id: string;
  content: any;
  translation?: TranslationMap;
  discussionId: string;
  approvedReply?: boolean;
};

export interface DiscussionReplyInterface extends ApiDataInterface {
  get content(): any;
  get translation(): TranslationMap;
  get discussion(): (DiscussionInterface & DiscussionRelationshipMeta) | undefined;
  get author(): UserInterface | undefined;
}
