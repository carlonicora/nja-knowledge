import { RequestMethod } from "@nestjs/common";

/**
 * The routes DiscussionController exposed before the move into this package, copied from
 * apps/api/src/features/content/discussion/controllers/discussion.controller.ts as it was. Handler name → path and HTTP method.
 */
export const DISCUSSION_ROUTES: Record<string, { path: string; method: RequestMethod }> = {
  findAll: { path: "discussions", method: RequestMethod.GET },
  findById: { path: "discussions/:discussionId", method: RequestMethod.GET },
  create: { path: "discussions", method: RequestMethod.POST },
  update: { path: "discussions/:discussionId", method: RequestMethod.PUT },
  delete: { path: "discussions/:discussionId", method: RequestMethod.DELETE },
  findByCommunityOfExpertise: {
    path: "communities-of-expertise/:communityOfExpertiseId/discussions",
    method: RequestMethod.GET,
  },
  findByTaxonomy: { path: "taxonomies/:taxonomyId/discussions", method: RequestMethod.GET },
  findByArticle: { path: "articles/:articleId/discussions", method: RequestMethod.GET },
  findByAuthor: { path: "users/:userId/discussions", method: RequestMethod.GET },
  propose: { path: "discussions/:discussionId/propose", method: RequestMethod.POST },
  approve: { path: "discussions/:discussionId/approve", method: RequestMethod.POST },
  reject: { path: "discussions/:discussionId/reject", method: RequestMethod.POST },
  patchTranslations: { path: "discussions/:discussionId/translations", method: RequestMethod.PATCH },
  approveReply: { path: "discussions/:discussionId/replies/:replyId/approve", method: RequestMethod.PATCH },
  generateArticle: { path: "discussions/:discussionId/articles", method: RequestMethod.POST },
  addTaxonomies: { path: "discussions/:discussionId/taxonomies", method: RequestMethod.POST },
  removeTaxonomies: { path: "discussions/:discussionId/taxonomies", method: RequestMethod.DELETE },
  addTaxonomy: { path: "discussions/:discussionId/taxonomies/:taxonomyId", method: RequestMethod.POST },
  removeTaxonomy: { path: "discussions/:discussionId/taxonomies/:taxonomyId", method: RequestMethod.DELETE },
};
