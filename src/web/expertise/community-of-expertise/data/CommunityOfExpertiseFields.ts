export enum CommunityOfExpertiseFields {
  communityOfExpertiseId = "communityOfExpertiseId",

  name = "name",
  description = "description",
  image = "image",
  translation = "translation",

  cluster = "cluster",
  parent = "parent",
  members = "members",
  managers = "managers",
  requesters = "requesters",

  // Row actions column, driven by ContentListTable's `context` (directory rows).
  actions = "actions",

  createdAt = "createdAt",
  updatedAt = "updatedAt",
}
