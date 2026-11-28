import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  modules: { Article: { name: "articles", pageUrl: "/articles" as string | undefined } },
  shared: undefined as any,
}));

vi.mock("../../../knowledge.registry", () => ({ KnowledgeModules: mocks.modules }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  usePageUrlGenerator:
    () =>
    ({ page, id }: { page: { pageUrl?: string }; id?: string }) =>
      `${page.pageUrl}${id ? `/${id}` : ""}`,
}));
vi.mock("@carlonicora/nextjs-jsonapi/core", () => ({
  rehydrate: (_module: unknown, data: unknown) => data,
}));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  SharedProvider: ({ value, children }: { value: unknown; children: ReactNode }) => {
    mocks.shared = value;
    return <>{children}</>;
  },
}));
vi.mock("../components/forms/ArticleDeleter", () => ({ default: () => null }));
vi.mock("../components/forms/ArticleEditor", () => ({ default: () => null }));
vi.mock("../data/ArticleService", () => ({ ArticleService: { findOne: vi.fn() } }));

import { ArticleProvider } from "./ArticleContext";

const article = { id: "a1", name: "Article one" } as any;

describe("ArticleProvider breadcrumb", () => {
  beforeEach(() => {
    mocks.shared = undefined;
  });

  it("links both breadcrumb items to the module page when the module has a pageUrl", () => {
    mocks.modules.Article.pageUrl = "/articles";
    render(<ArticleProvider dehydratedArticle={article}>child</ArticleProvider>);

    expect(mocks.shared.breadcrumbs).toEqual([
      { name: "entities.articles", href: "/articles" },
      { name: "Article one", href: "/articles/a1" },
    ]);
  });

  it("keeps the breadcrumb items without a link when the module has no pageUrl", () => {
    mocks.modules.Article.pageUrl = undefined;
    render(<ArticleProvider dehydratedArticle={article}>child</ArticleProvider>);

    expect(mocks.shared.breadcrumbs.map((item: { name: string }) => item.name)).toEqual([
      "entities.articles",
      "Article one",
    ]);
    expect(mocks.shared.breadcrumbs.every((item: { href?: string }) => item.href === undefined)).toBe(true);
  });
});
