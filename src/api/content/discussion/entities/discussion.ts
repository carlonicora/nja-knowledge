import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { CommunityOfExpertise } from "../../../expertise/community-of-expertise/entities/community-of-expertise";
import { Taxonomy } from "../../../expertise/taxonomy/entities/taxonomy";
import { User } from "@carlonicora/nestjs-neo4jsonapi";
import { Article } from "../../article/entities/article";
import { communityOfExpertiseMeta } from "../../../expertise/community-of-expertise/entities/community-of-expertise.meta";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { authorMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { articleMeta } from "../../article/entities/article.meta";
import { discussionMeta } from "./discussion.meta";

/**
 * Discussion Entity Type
 */
export type Discussion = Entity & {
  name: string;
  content: string;
  abstract?: string;
  tldr?: string;
  aiStatus?: string;
  language: string;
  status: string;
  translation?: string;
  abstractTranslation?: string;
  tldrTranslation?: string;
  company: Company;
  communityOfExpertise: CommunityOfExpertise;
  taxonomy?: Taxonomy[];
  author: User;
  article?: Article;
};

/**
 * Discussion Entity Descriptor
 *
 * Single source of truth for the Discussion entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const DiscussionDescriptor = defineEntity<Discussion>()({
  ...discussionMeta,

  description: "A discussion thread inside a community of expertise; an approved reply can be turned into an article.",

  chat: {
    summary: (data) => data.name ?? data.id,
    textSearchFields: ["name", "abstract", "tldr"],
  },

  fields: {
    name: { type: "string", required: true },
    content: { type: "string", required: true },
    abstract: { type: "string" },
    tldr: { type: "string" },
    // readOnly in structure/discussion.json: the generator omits readOnly fields from the
    // descriptor, so it is declared here by hand for the read path. Written only by the processors.
    aiStatus: { type: "string" },
    language: { type: "string", required: true },
    status: { type: "string", required: true, description: "cluster | proposed | knowledge" },
    translation: { type: "string" },
    abstractTranslation: { type: "string" },
    tldrTranslation: { type: "string" },
  },

  relationships: {
    communityOfExpertise: {
      model: communityOfExpertiseMeta,
      direction: "out",
      relationship: "CONTAINED_IN",
      cardinality: "one",
      dtoKey: "communityofexpertise",
    },
    taxonomy: {
      model: taxonomyMeta,
      direction: "in",
      relationship: "HAS_KNOWLEDGE",
      cardinality: "many",
      required: false,
      dtoKey: "taxonomies",
    },
    author: {
      model: authorMeta,
      direction: "in",
      relationship: "PUBLISHED",
      cardinality: "one",
      contextKey: "userId",
      dtoKey: "author",
      immutable: true,
    },
    article: {
      model: articleMeta,
      direction: "out",
      relationship: "GENERATES",
      cardinality: "one",
      required: false,
      dtoKey: "article",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
    },
  },
});

export type DiscussionDescriptorType = typeof DiscussionDescriptor;
