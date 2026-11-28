/** Today's routes of ExpertiseTranslationsController, copied from the controller before the move. */
export const EXPERTISE_TRANSLATIONS_ROUTES: Record<string, { method: string; path: string }> = {
  patchCluster: { method: "PATCH", path: "clusters/:clusterId/translations" },
  patchCommunity: { method: "PATCH", path: "communities-of-expertise/:communityOfExpertiseId/translations" },
};
