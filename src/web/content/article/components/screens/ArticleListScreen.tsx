"use client";

import { ArticleProvider } from "../../contexts/ArticleContext";
import ArticleListContainer from "../containers/ArticleListContainer";

export function ArticleListScreen() {
  return (
    <ArticleProvider>
      <ArticleListContainer />
    </ArticleProvider>
  );
}
