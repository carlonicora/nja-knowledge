import { render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  modules: { Article: { name: "articles", pageUrl: "/articles" as string | undefined } },
}));

vi.mock("../../../knowledge.registry", () => ({ KnowledgeModules: mocks.modules }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  registerTableGenerator: vi.fn(),
  usePageUrlGenerator:
    () =>
    ({ page, id }: { page: { pageUrl?: string }; id?: string }) =>
      `${page.pageUrl}${id ? `/${id}` : ""}`,
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  cellDate: vi.fn(),
  cellId: vi.fn(),
  Link: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
  Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  TooltipContent: () => null,
}));
vi.mock("../../common/components/ContentStatusBadge", () => ({ default: () => null }));
vi.mock("../../../common/hooks/useContentLanguage", () => ({ useContentLanguage: () => undefined }));

import { ArticleFields } from "../data/ArticleFields";
import { useArticleTableStructure } from "./useArticleTableStructure";

const article = { id: "a1", name: "Article one" } as any;

const renderNameCell = () => {
  const { result } = renderHook(() =>
    useArticleTableStructure({ data: [article], fields: [ArticleFields.name] } as any),
  );
  const column = result.current.columns[0] as any;
  render(<div data-testid="cell">{column.cell({ row: { original: { jsonApiData: article } } })}</div>);
};

describe("useArticleTableStructure name cell", () => {
  it("links the name to the article page when the module has a pageUrl", () => {
    mocks.modules.Article.pageUrl = "/articles";
    renderNameCell();

    expect(screen.getByRole("link", { name: "Article one" })).toHaveAttribute("href", "/articles/a1");
  });

  it("shows the name without a link when the module has no pageUrl", () => {
    mocks.modules.Article.pageUrl = undefined;
    renderNameCell();

    expect(screen.getByTestId("cell")).toHaveTextContent("Article one");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
