import { render, screen } from "@testing-library/react";
import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/TaxonomyContext", () => ({
  TaxonomyProvider: ({
    children,
    dehydratedTaxonomy,
  }: {
    children: ReactNode;
    dehydratedTaxonomy?: JsonApiHydratedDataInterface;
  }) => (
    <div data-testid="provider" data-dehydrated={dehydratedTaxonomy ? JSON.stringify(dehydratedTaxonomy) : ""}>
      {children}
    </div>
  ),
}));
vi.mock("../containers/TaxonomyListContainer", () => ({ default: () => <div data-testid="list-container" /> }));
vi.mock("../containers/TaxonomyContainer", () => ({ default: () => <div data-testid="container" /> }));

import { TaxonomyDetailScreen } from "./TaxonomyDetailScreen";
import { TaxonomyListScreen } from "./TaxonomyListScreen";

describe("Taxonomy screens", () => {
  it("list screen mounts provider and list container", () => {
    render(<TaxonomyListScreen />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", "");
    expect(provider).toContainElement(screen.getByTestId("list-container"));
    expect(screen.queryByTestId("container")).not.toBeInTheDocument();
  });

  it("detail screen passes the dehydrated record to the provider", () => {
    const dehydrated = { jsonApi: { id: "r1", type: "x" }, included: [] } as unknown as JsonApiHydratedDataInterface;

    render(<TaxonomyDetailScreen dehydratedTaxonomy={dehydrated} />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", JSON.stringify(dehydrated));
    expect(provider).toContainElement(screen.getByTestId("container"));
    expect(screen.queryByTestId("list-container")).not.toBeInTheDocument();
  });
});
