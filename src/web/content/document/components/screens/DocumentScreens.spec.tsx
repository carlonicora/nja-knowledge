import { render, screen } from "@testing-library/react";
import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/DocumentContext", () => ({
  DocumentProvider: ({
    children,
    dehydratedDocument,
  }: {
    children: ReactNode;
    dehydratedDocument?: JsonApiHydratedDataInterface;
  }) => (
    <div data-testid="provider" data-dehydrated={dehydratedDocument ? JSON.stringify(dehydratedDocument) : ""}>
      {children}
    </div>
  ),
}));
vi.mock("../containers/DocumentListContainer", () => ({ default: () => <div data-testid="list-container" /> }));
vi.mock("../containers/DocumentContainer", () => ({ default: () => <div data-testid="container" /> }));

import { DocumentDetailScreen } from "./DocumentDetailScreen";
import { DocumentListScreen } from "./DocumentListScreen";

describe("Document screens", () => {
  it("list screen mounts provider and list container", () => {
    render(<DocumentListScreen />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", "");
    expect(provider).toContainElement(screen.getByTestId("list-container"));
    expect(screen.queryByTestId("container")).not.toBeInTheDocument();
  });

  it("detail screen passes the dehydrated record to the provider", () => {
    const dehydrated = { jsonApi: { id: "r1", type: "x" }, included: [] } as unknown as JsonApiHydratedDataInterface;

    render(<DocumentDetailScreen dehydratedDocument={dehydrated} />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", JSON.stringify(dehydrated));
    expect(provider).toContainElement(screen.getByTestId("container"));
    expect(screen.queryByTestId("list-container")).not.toBeInTheDocument();
  });
});
