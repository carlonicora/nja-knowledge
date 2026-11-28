import { RequestMethod } from "@nestjs/common";

/**
 * The routes ArticleController exposed before the move into this package, copied from
 * apps/api/src/features/content/article/controllers/article.controller.ts as it was. Handler name → path and HTTP method.
 */
export const ARTICLE_ROUTES: Record<string, { path: string; method: RequestMethod }> = {
  findAll: { path: "articles", method: RequestMethod.GET },
  findById: { path: "articles/:articleId", method: RequestMethod.GET },
  create: { path: "articles", method: RequestMethod.POST },
  update: { path: "articles/:articleId", method: RequestMethod.PUT },
  delete: { path: "articles/:articleId", method: RequestMethod.DELETE },
  findByCommunityOfExpertise: {
    path: "communities-of-expertise/:communityOfExpertiseId/articles",
    method: RequestMethod.GET,
  },
  findByTaxonomy: { path: "taxonomies/:taxonomyId/articles", method: RequestMethod.GET },
  findByEditor: { path: "users/:userId/edited-articles", method: RequestMethod.GET },
  findByAuthor: { path: "users/:userId/articles", method: RequestMethod.GET },
  propose: { path: "articles/:articleId/propose", method: RequestMethod.POST },
  approve: { path: "articles/:articleId/approve", method: RequestMethod.POST },
  reject: { path: "articles/:articleId/reject", method: RequestMethod.POST },
  patchTranslations: { path: "articles/:articleId/translations", method: RequestMethod.PATCH },
  addTaxonomies: { path: "articles/:articleId/taxonomies", method: RequestMethod.POST },
  removeTaxonomies: { path: "articles/:articleId/taxonomies", method: RequestMethod.DELETE },
  addTaxonomy: { path: "articles/:articleId/taxonomies/:taxonomyId", method: RequestMethod.POST },
  removeTaxonomy: { path: "articles/:articleId/taxonomies/:taxonomyId", method: RequestMethod.DELETE },
  addEditors: { path: "articles/:articleId/users", method: RequestMethod.POST },
  removeEditors: { path: "articles/:articleId/users", method: RequestMethod.DELETE },
  addEditor: { path: "articles/:articleId/users/:editorId", method: RequestMethod.POST },
  removeEditor: { path: "articles/:articleId/users/:editorId", method: RequestMethod.DELETE },
};
