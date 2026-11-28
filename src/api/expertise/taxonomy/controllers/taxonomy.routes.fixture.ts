/** Today's routes of TaxonomyController, copied from the controller before the move. */
export const TAXONOMY_ROUTES: Record<string, { method: string; path: string }> = {
  findAll: { method: "GET", path: "taxonomies" },
  findById: { method: "GET", path: "taxonomies/:taxonomyId" },
  create: { method: "POST", path: "taxonomies" },
  update: { method: "PUT", path: "taxonomies/:taxonomyId" },
  delete: { method: "DELETE", path: "taxonomies/:taxonomyId" },
  findByParent: { method: "GET", path: "taxonomies/:taxonomyId/taxonomies" },
  findByCommunityOfExpertise: {
    method: "GET",
    path: "communities-of-expertise/:communityOfExpertiseId/taxonomies",
  },
  patchTranslations: { method: "PATCH", path: "taxonomies/:taxonomyId/translations" },
};
