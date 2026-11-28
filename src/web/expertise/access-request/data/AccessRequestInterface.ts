import { ApiDataInterface } from "@carlonicora/nextjs-jsonapi/core";

/** Neo4j label of the node the access was requested on. */
export const AccessRequestTarget = {
  cluster: "Cluster",
  communityOfExpertise: "CommunityOfExpertise",
} as const;

export type AccessRequestTarget = (typeof AccessRequestTarget)[keyof typeof AccessRequestTarget];

export interface AccessRequestInterface extends ApiDataInterface {
  get targetType(): string;
  get targetId(): string;
  get targetName(): string;
  get userId(): string;
  get userName(): string;
  get requestedAt(): Date | undefined;
}
