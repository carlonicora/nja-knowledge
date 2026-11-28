import { baseConfig, type ContentExtensionConfig } from "@carlonicora/nestjs-neo4jsonapi";
import {
  CONTENT_ACCESS_PREDICATES,
  KNOWLEDGE_CHUNK_QUEUE_ID,
  KNOWLEDGE_CONTENT_TYPES,
  KNOWLEDGE_JOB_NAMES,
  KNOWLEDGE_QUEUE_IDS,
} from "@carlonicora/nja-knowledge/api";

// The app's config factory: the chunk queue, the three content queues, their jobs and the content labels.
export default () => ({
  ...baseConfig,
  chunkQueues: { queueIds: [KNOWLEDGE_CHUNK_QUEUE_ID, ...Object.values(KNOWLEDGE_QUEUE_IDS)] },
  contentTypes: { types: [...KNOWLEDGE_CONTENT_TYPES] },
  jobNames: { process: { ...KNOWLEDGE_JOB_NAMES.process }, notifications: {} },
});

// Passed to bootstrap({ contentExtension }) in main.ts: the access rules of the library's /contents reads.
export const contentExtension: ContentExtensionConfig = {
  additionalRelationships: [],
  accessPredicates: CONTENT_ACCESS_PREDICATES,
};
