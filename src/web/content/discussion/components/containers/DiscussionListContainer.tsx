"use client";

import DiscussionList from "../lists/DiscussionList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

function DiscussionListContainerInternal() {
  return (
    <RoundPageContainer module={KnowledgeModules.Discussion} fullWidth>
      <DiscussionList fullWidth />
    </RoundPageContainer>
  );
}

export default function DiscussionListContainer() {
  return <DiscussionListContainerInternal />;
}
