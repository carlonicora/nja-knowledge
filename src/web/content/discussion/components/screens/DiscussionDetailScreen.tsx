"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { DiscussionProvider } from "../../contexts/DiscussionContext";
import DiscussionContainer from "../containers/DiscussionContainer";

export function DiscussionDetailScreen({
  dehydratedDiscussion,
}: {
  dehydratedDiscussion: JsonApiHydratedDataInterface;
}) {
  return (
    <DiscussionProvider dehydratedDiscussion={dehydratedDiscussion}>
      <DiscussionContainer />
    </DiscussionProvider>
  );
}
