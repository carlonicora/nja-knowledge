import { DataMeta, userMeta } from "@carlonicora/nestjs-neo4jsonapi";

export const documentMeta: DataMeta = {
  type: "documents",
  endpoint: "documents",
  nodeName: "document",
  labelName: "Document",
};

export const authorMeta: DataMeta = { ...userMeta, endpoint: "author", nodeName: "author" };
export const editorMeta: DataMeta = { ...userMeta, endpoint: "editor", nodeName: "editor" };
