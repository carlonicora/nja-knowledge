"use client";

import TaxonomyList from "../lists/TaxonomyList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

function TaxonomyListContainerInternal() {
  return (
    <RoundPageContainer module={KnowledgeModules.Taxonomy} fullWidth>
      <TaxonomyList fullWidth />
    </RoundPageContainer>
  );
}

export default function TaxonomyListContainer() {
  return <TaxonomyListContainerInternal />;
}
