import { RequestMethod } from "@nestjs/common";

/**
 * The routes ContentExtensionController exposed before the move into this package, copied from
 * apps/api/src/features/content/content-extension/controllers/content-extension.controller.ts as it was. Handler name → path and HTTP method.
 */
export const CONTENT_EXTENSION_ROUTES: Record<string, { path: string; method: RequestMethod }> = {
  findForUserFeed: { path: "contents/feed", method: RequestMethod.GET },
  findByTaxonomy: { path: "taxonomies/:taxonomyId/contents", method: RequestMethod.GET },
};
