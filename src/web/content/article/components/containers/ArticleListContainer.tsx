"use client";

import ArticleList from "../lists/ArticleList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

function ArticleListContainerInternal() {
  return (
    <RoundPageContainer module={KnowledgeModules.Article} fullWidth>
      <ArticleList fullWidth />
    </RoundPageContainer>
  );
}

export default function ArticleListContainer() {
  return <ArticleListContainerInternal />;
}
