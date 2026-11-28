import { TaxonomyInterface } from "../../taxonomy/data/TaxonomyInterface";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

/** Edge properties of `HAS_SKILL` (shared contract C3). */
export interface SkillUserMeta {
  proficiency: string;
}

export type SkillInput = {
  id: string;
  name: string;
  description?: any;
  image?: string;
  // Stored as a JSON string on the node; the model parses and stringifies it (C9).
  translation?: TranslationMap;
  taxonomyIds?: string[];
  userIds?: string[];
};

export interface SkillInterface extends ApiDataInterface {
  get name(): string;
  get description(): any;
  get image(): string;
  get translation(): TranslationMap | undefined;
  get taxonomies(): TaxonomyInterface[];
  get users(): (UserInterface & SkillUserMeta)[];
}
