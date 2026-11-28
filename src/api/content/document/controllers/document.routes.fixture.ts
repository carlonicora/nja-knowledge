import { RequestMethod } from "@nestjs/common";

/**
 * The routes DocumentController exposed before the move into this package, copied from
 * apps/api/src/features/content/document/controllers/document.controller.ts as it was. Handler name → path and HTTP method.
 */
export const DOCUMENT_ROUTES: Record<string, { path: string; method: RequestMethod }> = {
  findAll: { path: "documents", method: RequestMethod.GET },
  findById: { path: "documents/:documentId", method: RequestMethod.GET },
  create: { path: "documents", method: RequestMethod.POST },
  update: { path: "documents/:documentId", method: RequestMethod.PUT },
  delete: { path: "documents/:documentId", method: RequestMethod.DELETE },
  findByCommunityOfExpertise: {
    path: "communities-of-expertise/:communityOfExpertiseId/documents",
    method: RequestMethod.GET,
  },
  findByTaxonomy: { path: "taxonomies/:taxonomyId/documents", method: RequestMethod.GET },
  findByEditor: { path: "users/:userId/edited-documents", method: RequestMethod.GET },
  findByAuthor: { path: "users/:userId/documents", method: RequestMethod.GET },
  propose: { path: "documents/:documentId/propose", method: RequestMethod.POST },
  approve: { path: "documents/:documentId/approve", method: RequestMethod.POST },
  reject: { path: "documents/:documentId/reject", method: RequestMethod.POST },
  patchTranslations: { path: "documents/:documentId/translations", method: RequestMethod.PATCH },
  addTaxonomies: { path: "documents/:documentId/taxonomies", method: RequestMethod.POST },
  removeTaxonomies: { path: "documents/:documentId/taxonomies", method: RequestMethod.DELETE },
  addTaxonomy: { path: "documents/:documentId/taxonomies/:taxonomyId", method: RequestMethod.POST },
  removeTaxonomy: { path: "documents/:documentId/taxonomies/:taxonomyId", method: RequestMethod.DELETE },
  addEditors: { path: "documents/:documentId/users", method: RequestMethod.POST },
  removeEditors: { path: "documents/:documentId/users", method: RequestMethod.DELETE },
  addEditor: { path: "documents/:documentId/users/:editorId", method: RequestMethod.POST },
  removeEditor: { path: "documents/:documentId/users/:editorId", method: RequestMethod.DELETE },
};
