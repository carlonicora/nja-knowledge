import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ClusterService } from "../../data/ClusterService";
import ClusterAccessButtons from "./ClusterAccessButtons";

const currentUser = { id: "user-1", name: "Ada" };

vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({ currentUser }),
}));

vi.mock("../../data/ClusterService", () => ({
  ClusterService: { requestAccess: vi.fn(), rejectAccess: vi.fn(), findOne: vi.fn() },
}));

const cluster = (overrides: Record<string, any> = {}) =>
  ({
    id: "cluster-1",
    name: "Cluster",
    members: [],
    managers: [],
    requesters: [],
    ...overrides,
  }) as any;

describe("ClusterAccessButtons", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("offers to request access when the user is neither a member nor a requester", () => {
    render(<ClusterAccessButtons cluster={cluster()} />);

    expect(screen.getByTestId("cluster-request-access")).toBeInTheDocument();
    expect(screen.queryByTestId("cluster-request-pending")).not.toBeInTheDocument();
  });

  it("shows the pending badge when the user already asked", () => {
    render(<ClusterAccessButtons cluster={cluster({ requesters: [currentUser] })} />);

    expect(screen.getByTestId("cluster-request-pending")).toBeInTheDocument();
    expect(screen.queryByTestId("cluster-request-access")).not.toBeInTheDocument();
  });

  it("renders nothing for a member and nothing for a manager", () => {
    const { container: memberContainer } = render(
      <ClusterAccessButtons cluster={cluster({ members: [currentUser] })} />,
    );
    expect(memberContainer).toBeEmptyDOMElement();

    const { container: managerContainer } = render(
      <ClusterAccessButtons cluster={cluster({ managers: [currentUser] })} />,
    );
    expect(managerContainer).toBeEmptyDOMElement();
  });

  it("calls ClusterService.requestAccess and propagates the refreshed cluster", async () => {
    const refreshed = cluster({ requesters: [currentUser] });
    vi.mocked(ClusterService.findOne).mockResolvedValue(refreshed);
    const propagateChanges = vi.fn();

    render(<ClusterAccessButtons cluster={cluster()} propagateChanges={propagateChanges} />);

    fireEvent.click(screen.getByTestId("cluster-request-access"));

    await waitFor(() => expect(ClusterService.requestAccess).toHaveBeenCalledWith({ id: "cluster-1" }));
    await waitFor(() => expect(propagateChanges).toHaveBeenCalledWith(refreshed));
  });

  it("withdraws a pending request through rejectAccess", async () => {
    vi.mocked(ClusterService.findOne).mockResolvedValue(cluster());

    render(<ClusterAccessButtons cluster={cluster({ requesters: [currentUser] })} />);

    fireEvent.click(screen.getByText("features.cluster.access.withdraw"));

    await waitFor(() =>
      expect(ClusterService.rejectAccess).toHaveBeenCalledWith({ id: "cluster-1", userId: "user-1" }),
    );
  });
});
