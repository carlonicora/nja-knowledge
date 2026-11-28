import { render, screen } from "@testing-library/react";
import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/DiscussionContext", () => ({
  DiscussionProvider: ({
    children,
    dehydratedDiscussion,
  }: {
    children: ReactNode;
    dehydratedDiscussion?: JsonApiHydratedDataInterface;
  }) => (
    <div data-testid="provider" data-dehydrated={dehydratedDiscussion ? JSON.stringify(dehydratedDiscussion) : ""}>
      {children}
    </div>
  ),
}));
vi.mock("../containers/DiscussionListContainer", () => ({ default: () => <div data-testid="list-container" /> }));
vi.mock("../containers/DiscussionContainer", () => ({ default: () => <div data-testid="container" /> }));

import { DiscussionDetailScreen } from "./DiscussionDetailScreen";
import { DiscussionListScreen } from "./DiscussionListScreen";

describe("Discussion screens", () => {
  it("list screen mounts provider and list container", () => {
    render(<DiscussionListScreen />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", "");
    expect(provider).toContainElement(screen.getByTestId("list-container"));
    expect(screen.queryByTestId("container")).not.toBeInTheDocument();
  });

  it("detail screen passes the dehydrated record to the provider", () => {
    const dehydrated = { jsonApi: { id: "r1", type: "x" }, included: [] } as unknown as JsonApiHydratedDataInterface;

    render(<DiscussionDetailScreen dehydratedDiscussion={dehydrated} />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", JSON.stringify(dehydrated));
    expect(provider).toContainElement(screen.getByTestId("container"));
    expect(screen.queryByTestId("list-container")).not.toBeInTheDocument();
  });
});
