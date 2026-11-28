import { RequestMethod } from "@nestjs/common";

/**
 * The routes DiscussionReplyController exposed before the move into this package, copied from
 * apps/api/src/features/content/discussion-reply/controllers/discussion-reply.controller.ts as it was. Handler name → path and HTTP method.
 */
export const DISCUSSION_REPLY_ROUTES: Record<string, { path: string; method: RequestMethod }> = {
  findAll: { path: "discussion-replies", method: RequestMethod.GET },
  findById: { path: "discussion-replies/:discussionReplyId", method: RequestMethod.GET },
  create: { path: "discussion-replies", method: RequestMethod.POST },
  update: { path: "discussion-replies/:discussionReplyId", method: RequestMethod.PUT },
  delete: { path: "discussion-replies/:discussionReplyId", method: RequestMethod.DELETE },
  findByDiscussion: { path: "discussions/:discussionId/discussion-replies", method: RequestMethod.GET },
};
