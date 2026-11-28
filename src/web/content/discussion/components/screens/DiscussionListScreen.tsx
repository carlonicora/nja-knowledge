"use client";

import { DiscussionProvider } from "../../contexts/DiscussionContext";
import DiscussionListContainer from "../containers/DiscussionListContainer";

export function DiscussionListScreen() {
  return (
    <DiscussionProvider>
      <DiscussionListContainer />
    </DiscussionProvider>
  );
}
