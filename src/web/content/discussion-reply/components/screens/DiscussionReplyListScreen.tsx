"use client";

import { DiscussionReplyProvider } from "../../contexts/DiscussionReplyContext";
import DiscussionReplyListContainer from "../containers/DiscussionReplyListContainer";

export function DiscussionReplyListScreen() {
  return (
    <DiscussionReplyProvider>
      <DiscussionReplyListContainer />
    </DiscussionReplyProvider>
  );
}
