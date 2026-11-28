import { render, screen } from "@testing-library/react";
import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/CommunityOfExpertiseContext", () => ({
  CommunityOfExpertiseProvider: ({
    children,
    dehydratedCommunityOfExpertise,
  }: {
    children: ReactNode;
    dehydratedCommunityOfExpertise?: JsonApiHydratedDataInterface;
  }) => (
    <div
      data-testid="provider"
      data-dehydrated={dehydratedCommunityOfExpertise ? JSON.stringify(dehydratedCommunityOfExpertise) : ""}
    >
      {children}
    </div>
  ),
}));
vi.mock("../containers/CommunityOfExpertiseListContainer", () => ({
  default: () => <div data-testid="list-container" />,
}));
vi.mock("../containers/CommunityOfExpertiseContainer", () => ({ default: () => <div data-testid="container" /> }));

import { CommunityOfExpertiseDetailScreen } from "./CommunityOfExpertiseDetailScreen";
import { CommunityOfExpertiseListScreen } from "./CommunityOfExpertiseListScreen";

describe("CommunityOfExpertise screens", () => {
  it("list screen mounts provider and list container", () => {
    render(<CommunityOfExpertiseListScreen />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", "");
    expect(provider).toContainElement(screen.getByTestId("list-container"));
    expect(screen.queryByTestId("container")).not.toBeInTheDocument();
  });

  it("detail screen passes the dehydrated record to the provider", () => {
    const dehydrated = { jsonApi: { id: "r1", type: "x" }, included: [] } as unknown as JsonApiHydratedDataInterface;

    render(<CommunityOfExpertiseDetailScreen dehydratedCommunityOfExpertise={dehydrated} />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", JSON.stringify(dehydrated));
    expect(provider).toContainElement(screen.getByTestId("container"));
    expect(screen.queryByTestId("list-container")).not.toBeInTheDocument();
  });
});
