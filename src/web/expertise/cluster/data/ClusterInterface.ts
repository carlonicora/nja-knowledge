import { TranslationMap } from "../../../common/i18n/translationResolver";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

export type ClusterInput = {
  id: string;
  name: string;
  description?: any;
  // Stored as a JSON string on the node; the model parses and stringifies it,
  // exactly as it does for the BlockNote fields (shared contract C9).
  translation?: TranslationMap;
  parentId?: string;
  memberIds?: string[];
  managerIds?: string[];
  requesterIds?: string[];
};

export interface ClusterInterface extends ApiDataInterface {
  get name(): string;
  get description(): any;
  get isGlobal(): boolean;
  get translation(): TranslationMap | undefined;
  get parent(): ClusterInterface | undefined;
  get members(): UserInterface[];
  get managers(): UserInterface[];
  get requesters(): UserInterface[];
}
