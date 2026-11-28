import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { CommunityOfExpertise } from "../../community-of-expertise/entities/community-of-expertise";
import { communityOfExpertiseMeta } from "../../community-of-expertise/entities/community-of-expertise.meta";
import { taxonomyMeta } from "./taxonomy.meta";

/**
 * Taxonomy Entity Type
 */
export type Taxonomy = Entity & {
  name: string;
  description?: string;
  translation?: string;
  company: Company;
  parent?: Taxonomy;
  communityOfExpertise: CommunityOfExpertise;
};

/**
 * Taxonomy Entity Descriptor
 *
 * Single source of truth for the Taxonomy entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const TaxonomyDescriptor = defineEntity<Taxonomy>()({
  ...taxonomyMeta,

  description: "A two-level concept tree (parent + children) relating to one community of expertise.",

  chat: {
    summary: (data) => data.name ?? data.id,
    textSearchFields: ["name"],
  },

  fields: {
    name: { type: "string", required: true },
    description: { type: "string" },
    translation: { type: "string" },
  },

  relationships: {
    parent: {
      model: taxonomyMeta,
      direction: "out",
      relationship: "CHILD_OF",
      cardinality: "one",
      required: false,
      dtoKey: "parent",
    },
    communityOfExpertise: {
      model: communityOfExpertiseMeta,
      direction: "out",
      relationship: "RELATES_TO",
      cardinality: "one",
      dtoKey: "communityofexpertise",
    },
  },
});

export type TaxonomyDescriptorType = typeof TaxonomyDescriptor;
