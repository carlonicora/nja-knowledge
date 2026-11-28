import { describe, expect, it } from "vitest";
import {
  KNOWLEDGE_CHUNK_QUEUE_ID,
  KNOWLEDGE_CONTENT_TYPES,
  KNOWLEDGE_ENDPOINT_SEGMENTS,
  KNOWLEDGE_JOB_NAMES,
  KNOWLEDGE_MODULE_IDS,
  KNOWLEDGE_QUEUE_IDS,
  KNOWLEDGE_S3_FOLDERS,
} from "./index";

describe("shared constants", () => {
  it("keeps phlow's module ids", () => {
    expect(KNOWLEDGE_MODULE_IDS).toEqual({
      Cluster: "678cdb6d-1b1d-4ef3-afc4-a347894cd1ed",
      CommunityOfExpertise: "e76477e3-2867-4fd3-a4ee-e627008bda74",
      Taxonomy: "580ecdce-36ea-42ac-9528-1851c35240e9",
      ExpertiseSkill: "23d582a6-f124-4aed-bb25-a38d6ef69481",
      Document: "f8db20d2-aa60-440f-9370-f4b9e79694fc",
      Article: "ef652356-4c38-4f69-ae9a-d3e7474e3e26",
      Discussion: "7c61e8b5-f29b-4776-8156-5284ef19ee78",
      DiscussionReply: "bdf6a775-c8c9-4836-a24e-1b20412a175e",
    });
  });

  it("keeps today's queue and job names", () => {
    expect(KNOWLEDGE_CHUNK_QUEUE_ID).toBe("chunk");
    expect(KNOWLEDGE_QUEUE_IDS).toEqual({ DOCUMENT: "document", ARTICLE: "article", DISCUSSION: "discussion" });
    expect(Object.values(KNOWLEDGE_QUEUE_IDS)).toEqual(["document", "article", "discussion"]);
    expect(KNOWLEDGE_JOB_NAMES.process).toEqual({
      chunk: "process_chunk",
      document: "process_document",
      article: "process_article",
      discussion: "process_discussion",
    });
  });

  it("lists the four content types", () => {
    expect(KNOWLEDGE_CONTENT_TYPES).toEqual(["Article", "Discussion", "Document", "DiscussionReply"]);
  });

  it("names the S3 folders it writes", () => {
    expect(KNOWLEDGE_S3_FOLDERS).toEqual({
      documents: "documents",
      communitiesOfExpertise: "communities-of-expertise",
    });
  });

  it("keeps the child route segments the API mounts and the web calls", () => {
    expect(KNOWLEDGE_ENDPOINT_SEGMENTS).toEqual({
      propose: "propose",
      approve: "approve",
      reject: "reject",
      translations: "translations",
      directory: "directory",
      accessRequests: "access-requests",
      members: "members",
      managers: "managers",
      replies: "replies",
      role: "role",
    });
  });
});
