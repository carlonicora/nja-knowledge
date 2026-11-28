import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { CommunityOfExpertise } from "../../../expertise/community-of-expertise/entities/community-of-expertise";
import { Taxonomy } from "../../../expertise/taxonomy/entities/taxonomy";
import { User } from "@carlonicora/nestjs-neo4jsonapi";
import { communityOfExpertiseMeta } from "../../../expertise/community-of-expertise/entities/community-of-expertise.meta";
import { taxonomyMeta } from "../../../expertise/taxonomy/entities/taxonomy.meta";
import { authorMeta, userMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { documentMeta } from "./document.meta";

/**
 * Document Entity Type
 */
export type Document = Entity & {
  name: string;
  url: string;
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
  editor?: User[];
};

/**
 * Document Entity Descriptor
 *
 * Single source of truth for the Document entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const DocumentDescriptor = defineEntity<Document>()({
  ...documentMeta,

  description: "An uploaded file inside a community of expertise, summarised by AI and promotable to global knowledge.",

  chat: {
    summary: (data) => data.name ?? data.id,
    textSearchFields: ["name", "abstract", "tldr"],
  },

  fields: {
    name: { type: "string", required: true },
    url: { type: "string", required: true, description: "S3 object key." },
    abstract: { type: "string" },
    tldr: { type: "string" },
    // readOnly in structure/document.json: the generator omits readOnly fields from the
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
    editor: {
      model: userMeta,
      direction: "in",
      relationship: "EDITED",
      cardinality: "many",
      required: false,
      dtoKey: "editors",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
    },
  },
});

export type DocumentDescriptorType = typeof DocumentDescriptor;
