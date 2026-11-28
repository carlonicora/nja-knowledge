import { DataMeta, userMeta } from "@carlonicora/nestjs-neo4jsonapi";

export const articleMeta: DataMeta = {
  type: "articles",
  endpoint: "articles",
  nodeName: "article",
  labelName: "Article",
};

export const authorMeta: DataMeta = { ...userMeta, endpoint: "author", nodeName: "author" };
export const editorMeta: DataMeta = { ...userMeta, endpoint: "editor", nodeName: "editor" };
