import { defineEntity, Entity, Company } from "@carlonicora/nestjs-neo4jsonapi";
import { Discussion } from "../../discussion/entities/discussion";
import { User } from "@carlonicora/nestjs-neo4jsonapi";
import { discussionMeta } from "../../discussion/entities/discussion.meta";
import { authorMeta } from "@carlonicora/nestjs-neo4jsonapi";
import { discussionReplyMeta } from "./discussion-reply.meta";

/**
 * DiscussionReply Entity Type
 */
export type DiscussionReply = Entity & {
  content: string;
  translation?: string;
  company: Company;
  discussion: Discussion;
  author: User;
};

/**
 * DiscussionReply Entity Descriptor
 *
 * Single source of truth for the DiscussionReply entity configuration.
 * Auto-generates mapper, serialiser, constraints, and indexes.
 */
export const DiscussionReplyDescriptor = defineEntity<DiscussionReply>()({
  ...discussionReplyMeta,

  description: "A reply to a discussion; the author or a manager can mark it as the approved answer.",

  chat: {
    summary: (data) => data.id,
    textSearchFields: [],
  },

  fields: {
    content: { type: "string", required: true },
    translation: { type: "string" },
  },

  relationships: {
    discussion: {
      model: discussionMeta,
      direction: "out",
      relationship: "IN_REPLY_TO",
      cardinality: "one",
      dtoKey: "discussion",
      fields: [{ name: "approvedReply", type: "boolean", required: false }],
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
  },
});

export type DiscussionReplyDescriptorType = typeof DiscussionReplyDescriptor;
