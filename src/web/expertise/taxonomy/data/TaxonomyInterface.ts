import { CommunityOfExpertiseInterface } from "../../community-of-expertise/data/CommunityOfExpertiseInterface";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type TaxonomyInput = {
  id: string;
  name: string;
  description?: any;
  // Stored as a JSON string on the node; the model parses and stringifies it (C9).
  translation?: TranslationMap;
  parentId?: string;
  communityOfExpertiseId: string;
};

export interface TaxonomyInterface extends ApiDataInterface {
  get name(): string;
  get description(): any;
  get translation(): TranslationMap | undefined;
  get parent(): TaxonomyInterface | undefined;
  get communityOfExpertise(): CommunityOfExpertiseInterface;
}
