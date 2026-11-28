"use client";

import DiscussionReplyList from "../lists/DiscussionReplyList";
import { RoundPageContainer } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

function DiscussionReplyListContainerInternal() {
  return (
    <RoundPageContainer module={KnowledgeModules.DiscussionReply} fullWidth>
      <DiscussionReplyList fullWidth />
    </RoundPageContainer>
  );
}

export default function DiscussionReplyListContainer() {
  return <DiscussionReplyListContainerInternal />;
}
