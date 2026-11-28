/** Today's routes of ClusterController, copied from the controller before the move. */
export const CLUSTER_ROUTES: Record<string, { method: string; path: string }> = {
  findAll: { method: "GET", path: "clusters" },
  findDirectory: { method: "GET", path: "clusters/directory" },
  findById: { method: "GET", path: "clusters/:clusterId" },
  create: { method: "POST", path: "clusters" },
  update: { method: "PUT", path: "clusters/:clusterId" },
  delete: { method: "DELETE", path: "clusters/:clusterId" },
  findByParent: { method: "GET", path: "clusters/:clusterId/clusters" },
  findByMember: { method: "GET", path: "users/:userId/clusters" },
  findByManager: { method: "GET", path: "users/:userId/managed-clusters" },
  findByRequester: { method: "GET", path: "users/:userId/requested-clusters" },
  requestAccess: { method: "POST", path: "clusters/:clusterId/access-requests" },
  rejectAccess: { method: "DELETE", path: "clusters/:clusterId/access-requests/:userId" },
  approveAccess: { method: "POST", path: "clusters/:clusterId/members/:userId" },
  removeMember: { method: "DELETE", path: "clusters/:clusterId/members/:userId" },
  addManager: { method: "POST", path: "clusters/:clusterId/managers/:userId" },
  removeManager: { method: "DELETE", path: "clusters/:clusterId/managers/:userId" },
};
