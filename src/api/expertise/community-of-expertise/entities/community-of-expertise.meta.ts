import { DataMeta, userMeta } from "@carlonicora/nestjs-neo4jsonapi";

export const communityOfExpertiseMeta: DataMeta = {
  type: "communities-of-expertise",
  endpoint: "communities-of-expertise",
  nodeName: "communityOfExpertise",
  labelName: "CommunityOfExpertise",
};

export const memberMeta: DataMeta = { ...userMeta, endpoint: "member", nodeName: "member" };
export const managerMeta: DataMeta = { ...userMeta, endpoint: "manager", nodeName: "manager" };
export const requesterMeta: DataMeta = { ...userMeta, endpoint: "requester", nodeName: "requester" };
