import { CommunityOfExpertiseInterface } from "../../../expertise/community-of-expertise/data/CommunityOfExpertiseInterface";
import { TaxonomyInterface } from "../../../expertise/taxonomy/data/TaxonomyInterface";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import {
  BlockNoteTranslationMap,
  ScalarTranslationMap,
  TranslationMap,
} from "../../../common/i18n/translationResolver";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type DocumentInput = {
  id: string;
  name: string;
  url: string;
  abstract?: any;
  tldr?: string;
  language: string;
  status: string;
  translation?: TranslationMap;
  abstractTranslation?: BlockNoteTranslationMap;
  tldrTranslation?: ScalarTranslationMap;
  communityOfExpertiseId: string;
  taxonomyIds?: string[];
  editorIds?: string[];
};

export interface DocumentInterface extends ApiDataInterface {
  get name(): string;
  get url(): string;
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
  get editors(): UserInterface[];
}
