// The library routes a content chunk to the queue named after its label in lower case,
// so these names are fixed by the labels and cannot carry a package prefix.
export const KNOWLEDGE_CHUNK_QUEUE_ID = "chunk";
export const KNOWLEDGE_QUEUE_IDS = { DOCUMENT: "document", ARTICLE: "article", DISCUSSION: "discussion" } as const;
export const KNOWLEDGE_JOB_NAMES = {
  process: {
    chunk: "process_chunk",
    document: "process_document",
    article: "process_article",
    discussion: "process_discussion",
  },
} as const;
export const KNOWLEDGE_CONTENT_TYPES = ["Article", "Discussion", "Document", "DiscussionReply"] as const;
