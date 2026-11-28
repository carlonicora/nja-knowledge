import { defineEntity, Entity, Company, S3Service } from "@carlonicora/nestjs-neo4jsonapi";
import { Cluster } from "../../cluster/entities/cluster";
import { User } from "@carlonicora/nestjs-neo4jsonapi";
import { clusterMeta } from "../../cluster/entities/cluster.meta";
import { userMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { communityOfExpertiseMeta } from "./community-of-expertise.meta";

/**
 * CommunityOfExpertise Entity Type
 */
export type CommunityOfExpertise = Entity & {
  name: string;
  description?: string;
  image?: string;
  translation?: string;
  company: Company;
  cluster: Cluster;
  parent?: CommunityOfExpertise;
  member?: User[];
  manager?: User[];
  requester?: User[];
};

/**
 * CommunityOfExpertise Entity Descriptor
 *
 * Single source of truth for the CommunityOfExpertise entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const CommunityOfExpertiseDescriptor = defineEntity<CommunityOfExpertise>()({
  ...communityOfExpertiseMeta,
  injectServices: [S3Service],

  description: "A thematic group of people and content inside a cluster; nested through SUBSET_OF.",

  chat: {
    summary: (data) => data.name ?? data.id,
    textSearchFields: ["name"],
  },

  fields: {
    name: { type: "string", required: true },
    description: { type: "string" },
    image: {
      type: "string",
      description: "Community image, stored as an S3 key and resolved to a public URL on read.",
      transform: async (data, services) => {
        if (!data.image) return undefined;
        if (data.image.startsWith("~")) return data.image.substring(1);
        return await services.S3Service.generateSignedUrl({ key: data.image, isPublic: true });
      },
    },
    translation: { type: "string" },
  },

  relationships: {
    cluster: {
      model: clusterMeta,
      direction: "out",
      relationship: "PART_OF",
      cardinality: "one",
      dtoKey: "cluster",
    },
    parent: {
      model: communityOfExpertiseMeta,
      direction: "out",
      relationship: "SUBSET_OF",
      cardinality: "one",
      required: false,
      dtoKey: "parent",
    },
    member: {
      model: userMeta,
      direction: "in",
      relationship: "HAS_EXPERTISE",
      cardinality: "many",
      required: false,
      dtoKey: "members",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
      fields: [{ name: "role", type: "string", required: true }],
    },
    manager: {
      model: userMeta,
      direction: "in",
      relationship: "MANAGES",
      cardinality: "many",
      required: false,
      dtoKey: "managers",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
    },
    requester: {
      model: userMeta,
      direction: "in",
      relationship: "REQUESTED_ACCESS_TO",
      cardinality: "many",
      required: false,
      dtoKey: "requesters",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
    },
  },
});

export type CommunityOfExpertiseDescriptorType = typeof CommunityOfExpertiseDescriptor;
