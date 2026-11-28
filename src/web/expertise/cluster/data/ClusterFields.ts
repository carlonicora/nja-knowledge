export enum ClusterFields {
  clusterId = "clusterId",

  name = "name",
  description = "description",
  isGlobal = "isGlobal",
  translation = "translation",

  parent = "parent",
  members = "members",
  managers = "managers",
  requesters = "requesters",

  // Row actions column, driven by ContentListTable's `context` (directory rows).
  actions = "actions",

  createdAt = "createdAt",
  updatedAt = "updatedAt",
}
