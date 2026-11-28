"use client";

import DocumentList from "../lists/DocumentList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

function DocumentListContainerInternal() {
  return (
    <RoundPageContainer module={KnowledgeModules.Document} fullWidth>
      <DocumentList fullWidth />
    </RoundPageContainer>
  );
}

export default function DocumentListContainer() {
  return <DocumentListContainerInternal />;
}
