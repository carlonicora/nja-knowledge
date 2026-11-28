import { ClusterInterface } from "../../cluster/data/ClusterInterface";
import { TranslationMap } from "../../../common/i18n/translationResolver";
import { UserInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

/** Edge properties of `HAS_EXPERTISE` (shared contract C3). */
export interface CommunityMemberMeta {
  role: string;
}

export type CommunityOfExpertiseInput = {
  id: string;
  name: string;
  description?: any;
  image?: string;
  // Stored as a JSON string on the node; the model parses and stringifies it (C9).
  translation?: TranslationMap;
  clusterId: string;
  parentId?: string;
  memberIds?: string[];
  managerIds?: string[];
  requesterIds?: string[];
};

export interface CommunityOfExpertiseInterface extends ApiDataInterface {
  get name(): string;
  get description(): any;
  get image(): string;
  get translation(): TranslationMap | undefined;
  get cluster(): ClusterInterface;
  get parent(): CommunityOfExpertiseInterface | undefined;
  get members(): (UserInterface & CommunityMemberMeta)[];
  get managers(): UserInterface[];
  get requesters(): UserInterface[];
}
