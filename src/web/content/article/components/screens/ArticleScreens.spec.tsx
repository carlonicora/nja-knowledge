import { render, screen } from "@testing-library/react";
import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/ArticleContext", () => ({
  ArticleProvider: ({
    children,
    dehydratedArticle,
  }: {
    children: ReactNode;
    dehydratedArticle?: JsonApiHydratedDataInterface;
  }) => (
    <div data-testid="provider" data-dehydrated={dehydratedArticle ? JSON.stringify(dehydratedArticle) : ""}>
      {children}
    </div>
  ),
}));
vi.mock("../containers/ArticleListContainer", () => ({ default: () => <div data-testid="list-container" /> }));
vi.mock("../containers/ArticleContainer", () => ({ default: () => <div data-testid="container" /> }));

import { ArticleDetailScreen } from "./ArticleDetailScreen";
import { ArticleListScreen } from "./ArticleListScreen";

describe("Article screens", () => {
  it("list screen mounts provider and list container", () => {
    render(<ArticleListScreen />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", "");
    expect(provider).toContainElement(screen.getByTestId("list-container"));
    expect(screen.queryByTestId("container")).not.toBeInTheDocument();
  });

  it("detail screen passes the dehydrated record to the provider", () => {
    const dehydrated = { jsonApi: { id: "r1", type: "x" }, included: [] } as unknown as JsonApiHydratedDataInterface;

    render(<ArticleDetailScreen dehydratedArticle={dehydrated} />);

    const provider = screen.getByTestId("provider");
    expect(provider).toHaveAttribute("data-dehydrated", JSON.stringify(dehydrated));
    expect(provider).toContainElement(screen.getByTestId("container"));
    expect(screen.queryByTestId("list-container")).not.toBeInTheDocument();
  });
});
