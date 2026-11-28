import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  modules: { Article: { name: "articles", pageUrl: "/articles" as string | undefined } },
  push: vi.fn(),
}));

vi.mock("../../../../knowledge.registry", () => ({ KnowledgeModules: mocks.modules }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  useI18nRouter: () => ({ push: mocks.push }),
  usePageUrlGenerator:
    () =>
    ({ page, id }: { page: { pageUrl?: string }; id?: string }) =>
      `${page.pageUrl}${id ? `/${id}` : ""}`,
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Button: ({ children, ...rest }: { children: ReactNode }) => <button {...rest}>{children}</button>,
  errorToast: vi.fn(),
}));
vi.mock("../../data/DiscussionService", () => ({
  DiscussionService: { generateArticle: vi.fn(async () => ({ id: "a1" })) },
}));

import { DiscussionService } from "../../data/DiscussionService";
import GenerateArticleButton from "./GenerateArticleButton";

const discussion = { id: "d1" } as any;

describe("GenerateArticleButton", () => {
  afterEach(() => {
    mocks.push.mockClear();
  });

  it("opens the generated article when the article module has a pageUrl", async () => {
    mocks.modules.Article.pageUrl = "/articles";
    render(<GenerateArticleButton discussion={discussion} />);

    fireEvent.click(screen.getByTestId("generate-article"));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/articles/a1"));
  });

  it("does not navigate when the article module has no pageUrl", async () => {
    mocks.modules.Article.pageUrl = undefined;
    render(<GenerateArticleButton discussion={discussion} />);

    fireEvent.click(screen.getByTestId("generate-article"));

    await waitFor(() => expect(DiscussionService.generateArticle).toHaveBeenCalledWith({ id: "d1" }));
    await waitFor(() => expect(screen.getByTestId("generate-article")).not.toBeDisabled());
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
