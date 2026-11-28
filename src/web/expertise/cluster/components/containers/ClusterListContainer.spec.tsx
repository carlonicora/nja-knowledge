import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ roles: [] as string[] }));

vi.mock("@carlonicora/nextjs-jsonapi", () => ({
  getRoleId: () => ({ Administrator: "role-admin", CompanyAdministrator: "role-company-admin" }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/core", () => ({
  Modules: new Proxy({}, { get: (_target, key) => ({ name: String(key) }) }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({ hasRole: (roleId: string) => mocks.roles.includes(roleId) }),
}));
vi.mock("@carlonicora/nextjs-jsonapi/client", () => ({ useDataListRetriever: () => ({}) }));
vi.mock("@carlonicora/nextjs-jsonapi/components", () => ({
  ContentListTable: () => <div data-testid="cluster-directory" />,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../hooks/useClusterTableStructure", () => ({}));
vi.mock("../forms/ClusterAccessButtons", () => ({ default: () => <div /> }));
vi.mock("../lists/ClusterList", () => ({ default: () => <div data-testid="cluster-list" /> }));
vi.mock("../../data/ClusterService", () => ({ ClusterService: { findDirectory: vi.fn() } }));

import ClusterListContainer from "./ClusterListContainer";

describe("ClusterListContainer", () => {
  beforeEach(() => {
    mocks.roles = [];
  });

  it("hides the directory for administrators", () => {
    for (const role of ["role-admin", "role-company-admin"]) {
      mocks.roles = [role];
      const { unmount } = render(<ClusterListContainer />);

      expect(screen.getByTestId("cluster-list")).toBeInTheDocument();
      expect(screen.queryByTestId("cluster-directory")).not.toBeInTheDocument();
      unmount();
    }
  });

  it("shows the directory to everyone else", () => {
    render(<ClusterListContainer />);

    expect(screen.getByTestId("cluster-directory")).toBeInTheDocument();
  });
});
