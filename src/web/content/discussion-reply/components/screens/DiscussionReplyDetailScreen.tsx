"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { DiscussionReplyProvider } from "../../contexts/DiscussionReplyContext";
import DiscussionReplyContainer from "../containers/DiscussionReplyContainer";

export function DiscussionReplyDetailScreen({
  dehydratedDiscussionReply,
}: {
  dehydratedDiscussionReply: JsonApiHydratedDataInterface;
}) {
  return (
    <DiscussionReplyProvider dehydratedDiscussionReply={dehydratedDiscussionReply}>
      <DiscussionReplyContainer />
    </DiscussionReplyProvider>
  );
}
