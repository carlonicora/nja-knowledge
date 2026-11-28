import { DataMeta, userMeta } from "@carlonicora/nestjs-neo4jsonapi";

export const clusterMeta: DataMeta = {
  type: "clusters",
  endpoint: "clusters",
  nodeName: "cluster",
  labelName: "Cluster",
};

export const memberMeta: DataMeta = { ...userMeta, endpoint: "member", nodeName: "member" };
export const managerMeta: DataMeta = { ...userMeta, endpoint: "manager", nodeName: "manager" };
export const requesterMeta: DataMeta = { ...userMeta, endpoint: "requester", nodeName: "requester" };
