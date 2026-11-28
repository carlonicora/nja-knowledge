/** Today's routes of CommunityOfExpertiseController, copied from the controller before the move. */
export const COMMUNITY_OF_EXPERTISE_ROUTES: Record<string, { method: string; path: string }> = {
  findAll: { method: "GET", path: "communities-of-expertise" },
  findDirectory: { method: "GET", path: "communities-of-expertise/directory" },
  findById: { method: "GET", path: "communities-of-expertise/:communityOfExpertiseId" },
  create: { method: "POST", path: "communities-of-expertise" },
  update: { method: "PUT", path: "communities-of-expertise/:communityOfExpertiseId" },
  delete: { method: "DELETE", path: "communities-of-expertise/:communityOfExpertiseId" },
  findByCluster: { method: "GET", path: "clusters/:clusterId/communities-of-expertise" },
  findByParent: {
    method: "GET",
    path: "communities-of-expertise/:communityOfExpertiseId/communities-of-expertise",
  },
  findByMember: { method: "GET", path: "users/:userId/communities-of-expertise" },
  requestAccess: { method: "POST", path: "communities-of-expertise/:communityOfExpertiseId/access-requests" },
  rejectAccess: { method: "DELETE", path: "communities-of-expertise/:communityOfExpertiseId/access-requests/:userId" },
  approveAccess: { method: "POST", path: "communities-of-expertise/:communityOfExpertiseId/members/:userId" },
  removeMember: { method: "DELETE", path: "communities-of-expertise/:communityOfExpertiseId/members/:userId" },
  updateMemberRole: { method: "PATCH", path: "communities-of-expertise/:communityOfExpertiseId/members/:userId/role" },
  addManager: { method: "POST", path: "communities-of-expertise/:communityOfExpertiseId/managers/:userId" },
  removeManager: { method: "DELETE", path: "communities-of-expertise/:communityOfExpertiseId/managers/:userId" },
};
