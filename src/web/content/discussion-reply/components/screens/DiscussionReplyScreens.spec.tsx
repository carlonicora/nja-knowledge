import { render, screen } from "@testing-library/react";
import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/DiscussionReplyContext", () => ({
  DiscussionReplyProvider: ({
    children,
    dehydratedDiscussionReply,
  }: {
    children: ReactNode;
    dehydratedDiscussionReply?: JsonApiHydratedDataInterface;
  }) => (
    <div
      data-testid="provider"
      data-dehydrated={dehydratedDiscussionReply ? JSON.stringify(dehydratedDiscussionReply) : ""}
    >
      {children}
    </div>
  ),
}));
vi.mock("../containers/DiscussionReplyListContainer", () => ({ default: () => <div data-testid="list-container" /> }));
vi.mock("../containers/DiscussionReplyContainer", () => ({ default: () => <div data-testid="container" /> }));

import { DiscussionReplyDetailScreen } from "./DiscussionReplyDetailScreen";
import { DiscussionReplyListScreen } from "./DiscussionReplyListScreen";

describe("DiscussionReply screens", () => {
  it("list screen mounts provider and list container", () => {
    render(<DiscussionReplyListScreen />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", "");
    expect(provider).toContainElement(screen.getByTestId("list-container"));
    expect(screen.queryByTestId("container")).not.toBeInTheDocument();
  });

  it("detail screen passes the dehydrated record to the provider", () => {
    const dehydrated = { jsonApi: { id: "r1", type: "x" }, included: [] } as unknown as JsonApiHydratedDataInterface;

    render(<DiscussionReplyDetailScreen dehydratedDiscussionReply={dehydrated} />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", JSON.stringify(dehydrated));
    expect(provider).toContainElement(screen.getByTestId("container"));
    expect(screen.queryByTestId("list-container")).not.toBeInTheDocument();
  });
});
