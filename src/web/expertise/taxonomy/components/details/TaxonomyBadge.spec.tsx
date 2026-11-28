import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  modules: { Taxonomy: { name: "taxonomies", pageUrl: "/taxonomies" as string | undefined } },
}));

vi.mock("../../../../knowledge.registry", () => ({ KnowledgeModules: mocks.modules }));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({
  usePageUrlGenerator:
    () =>
    ({ page, id }: { page: { pageUrl?: string }; id?: string }) =>
      `${page.pageUrl}${id ? `/${id}` : ""}`,
}));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  Badge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("../../../../common/hooks/useContentLanguage", () => ({ useContentLanguage: () => undefined }));

import { TaxonomyBadge } from "./TaxonomyBadge";

const taxonomy = { id: "t1", name: "Physics" } as any;

describe("TaxonomyBadge", () => {
  it("links the badge to the taxonomy page when the module has a pageUrl", () => {
    mocks.modules.Taxonomy.pageUrl = "/taxonomies";
    render(<TaxonomyBadge taxonomy={taxonomy} />);

    const badge = screen.getByTestId("taxonomy-badge");
    expect(badge.tagName).toBe("A");
    expect(badge).toHaveAttribute("href", "/taxonomies/t1");
    expect(badge).toHaveTextContent("Physics");
  });

  it("shows the badge without a link when the module has no pageUrl", () => {
    mocks.modules.Taxonomy.pageUrl = undefined;
    render(<TaxonomyBadge taxonomy={taxonomy} />);

    const badge = screen.getByTestId("taxonomy-badge");
    expect(badge.tagName).toBe("SPAN");
    expect(badge).toHaveTextContent("Physics");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
