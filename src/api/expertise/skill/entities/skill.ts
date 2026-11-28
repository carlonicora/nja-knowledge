import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { Taxonomy } from "../../taxonomy/entities/taxonomy";
import { User } from "@carlonicora/nestjs-neo4jsonapi";
import { taxonomyMeta } from "../../taxonomy/entities/taxonomy.meta";
import { userMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { skillMeta } from "./skill.meta";

/**
 * Skill Entity Type
 */
export type Skill = Entity & {
  name: string;
  description?: string;
  image?: string;
  translation?: string;
  company: Company;
  taxonomy: Taxonomy[];
  user?: User[];
};

/**
 * Skill Entity Descriptor
 *
 * Single source of truth for the Skill entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const SkillDescriptor = defineEntity<Skill>()({
  ...skillMeta,

  description: "A skill composed by taxonomies, held by users at a proficiency.",

  chat: {
    summary: (data) => data.name ?? data.id,
    textSearchFields: ["name"],
  },

  fields: {
    name: { type: "string", required: true },
    description: { type: "string" },
    image: { type: "string" },
    translation: { type: "string" },
  },

  relationships: {
    taxonomy: {
      model: taxonomyMeta,
      direction: "out",
      relationship: "COMPOSED_BY",
      cardinality: "many",
      dtoKey: "taxonomies",
    },
    user: {
      model: userMeta,
      direction: "in",
      relationship: "HAS_SKILL",
      cardinality: "many",
      required: false,
      dtoKey: "users",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
      fields: [{ name: "proficiency", type: "string", required: true }],
    },
  },
});

export type SkillDescriptorType = typeof SkillDescriptor;
