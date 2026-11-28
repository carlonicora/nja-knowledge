import { defineEntity, Entity } from "@carlonicora/nestjs-neo4jsonapi";
import { accessRequestMeta } from "./access-request.meta";

/**
 * AccessRequest is a READ-ONLY PROJECTION, not a stored node.
 *
 * A pending request is the `REQUESTED_ACCESS_TO` edge between a User and either
 * a Cluster or a CommunityOfExpertise. The repository flattens both into this
 * one shape so a manager gets a single inbox. Nothing ever writes an
 * `:AccessRequest` node — approval and rejection go through the Cluster and
 * CommunityOfExpertise services.
 */
export type AccessRequest = Entity & {
  targetType: string;
  targetId: string;
  targetName: string;
  userId: string;
  userName?: string;
  requestedAt?: Date;
};

export const AccessRequestDescriptor = defineEntity<AccessRequest>()({
  ...accessRequestMeta,

  description: "A pending request to join a cluster or a community of expertise.",

  isCompanyScoped: true,

  fields: {
    targetType: { type: "string", required: true },
    targetId: { type: "string", required: true },
    targetName: { type: "string", required: true },
    userId: { type: "string", required: true },
    userName: { type: "string" },
    // A point in time: `datetime`, never `string` — see references/date-handling.md.
    requestedAt: { type: "datetime" },
  },

  relationships: {},
});

export type AccessRequestDescriptorType = typeof AccessRequestDescriptor;
