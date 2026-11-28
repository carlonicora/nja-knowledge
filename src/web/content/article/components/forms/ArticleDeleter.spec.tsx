import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  modules: { Article: { name: "articles", pageUrl: "/articles" as string | undefined } },
  deleterProps: undefined as any,
}));

vi.mock("../../../../knowledge.registry", () => ({ KnowledgeModules: mocks.modules }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  usePageUrlGenerator:
    () =>
    ({ page, id }: { page: { pageUrl?: string }; id?: string }) =>
      `${page.pageUrl}${id ? `/${id}` : ""}`,
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  CommonDeleter: (props: unknown) => {
    mocks.deleterProps = props;
    return null;
  },
}));
vi.mock("../../data/ArticleService", () => ({ ArticleService: { delete: vi.fn() } }));

import ArticleDeleter from "./ArticleDeleter";

const article = { id: "a1", name: "Article one" } as any;

describe("ArticleDeleter", () => {
  it("redirects to the module page after a delete when the module has a pageUrl", () => {
    mocks.modules.Article.pageUrl = "/articles";
    render(<ArticleDeleter article={article} />);

    expect(mocks.deleterProps.redirectTo).toBe("/articles");
  });

  it("does not redirect when the module has no pageUrl", () => {
    mocks.modules.Article.pageUrl = undefined;
    render(<ArticleDeleter article={article} />);

    expect(mocks.deleterProps.redirectTo).toBeUndefined();
  });
});
