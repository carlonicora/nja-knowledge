import { CommunityOfExpertiseInterface } from "../../../expertise/community-of-expertise/data/CommunityOfExpertiseInterface";
import { TaxonomyInterface } from "../../../expertise/taxonomy/data/TaxonomyInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ArticleInterface } from "../../article/data/ArticleInterface";
import {
  BlockNoteTranslationMap,
  ScalarTranslationMap,
  TranslationMap,
} from "../../../common/i18n/translationResolver";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type DiscussionInput = {
  id: string;
  name: string;
  content: any;
  abstract?: any;
  tldr?: string;
  language: string;
  status: string;
  translation?: TranslationMap;
  abstractTranslation?: BlockNoteTranslationMap;
  tldrTranslation?: ScalarTranslationMap;
  communityOfExpertiseId: string;
  taxonomyIds?: string[];
  articleId?: string;
};

export interface DiscussionInterface extends ApiDataInterface {
  get name(): string;
  get content(): any;
  get abstract(): any;
  get tldr(): string;
  get aiStatus(): string;
  get language(): string;
  get status(): string;
  get translation(): TranslationMap;
  get abstractTranslation(): BlockNoteTranslationMap;
  get tldrTranslation(): ScalarTranslationMap;
  get communityOfExpertise(): CommunityOfExpertiseInterface;
  get taxonomies(): TaxonomyInterface[];
  get author(): UserInterface | undefined;
  get article(): ArticleInterface | undefined;
}
