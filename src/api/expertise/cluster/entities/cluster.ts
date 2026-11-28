import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { User } from "@carlonicora/nestjs-neo4jsonapi";
import { userMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { clusterMeta } from "./cluster.meta";

/**
 * Cluster Entity Type
 */
export type Cluster = Entity & {
  name: string;
  description?: string;
  isGlobal?: boolean;
  translation?: string;
  company: Company;
  parent?: Cluster;
  member?: User[];
  manager?: User[];
  requester?: User[];
};

/**
 * Cluster Entity Descriptor
 *
 * Single source of truth for the Cluster entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const ClusterDescriptor = defineEntity<Cluster>()({
  ...clusterMeta,

  description: "A nestable geographical grouping (global, region, country, operator) holding communities of expertise.",

  chat: {
    summary: (data) => data.name ?? data.id,
    textSearchFields: ["name"],
  },

  fields: {
    name: { type: "string", required: true },
    description: { type: "string" },
    // readOnly in structure/cluster.json: the generator omits readOnly fields from the
    // descriptor, so it is declared here by hand for the read path. Never written by CRUD.
    isGlobal: { type: "boolean", description: "True only for the company's root cluster." },
    translation: { type: "string", description: "JSON map { lang: { field: value } }." },
  },

  relationships: {
    parent: {
      model: clusterMeta,
      direction: "out",
      relationship: "INSIDE",
      cardinality: "one",
      required: false,
      dtoKey: "parent",
    },
    member: {
      model: userMeta,
      direction: "in",
      relationship: "PART_OF",
      cardinality: "many",
      required: false,
      dtoKey: "members",
      // Set only through its dedicated route: a PUT from the editor never replaces it,
      // while nested reads and the add/remove routes keep working (unlike readOnly).
      immutable: true,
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

export type ClusterDescriptorType = typeof ClusterDescriptor;
