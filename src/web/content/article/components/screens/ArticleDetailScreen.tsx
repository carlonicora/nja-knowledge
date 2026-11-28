"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { ArticleProvider } from "../../contexts/ArticleContext";
import ArticleContainer from "../containers/ArticleContainer";

export function ArticleDetailScreen({ dehydratedArticle }: { dehydratedArticle: JsonApiHydratedDataInterface }) {
  return (
    <ArticleProvider dehydratedArticle={dehydratedArticle}>
      <ArticleContainer />
    </ArticleProvider>
  );
}
