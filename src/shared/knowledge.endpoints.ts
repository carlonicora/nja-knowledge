/**
 * Route segments the API mounts under an entity (`<endpoint>/:id/<segment>`), shared by the API
 * controllers' route paths and the web services' `EndpointCreator` `childEndpoint`, so each
 * string exists in one place.
 */
export const KNOWLEDGE_ENDPOINT_SEGMENTS = {
  propose: "propose",
  approve: "approve",
  reject: "reject",
  translations: "translations",
  directory: "directory",
  accessRequests: "access-requests",
  members: "members",
  managers: "managers",
  replies: "replies",
  role: "role",
} as const;
