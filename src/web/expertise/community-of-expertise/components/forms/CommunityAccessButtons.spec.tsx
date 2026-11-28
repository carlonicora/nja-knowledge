import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CommunityOfExpertiseService } from "../../data/CommunityOfExpertiseService";
import CommunityAccessButtons from "./CommunityAccessButtons";

const currentUser = { id: "user-1", name: "Ada" };

vi.mock("@carlonicora/nextjs-jsonapi/contexts", () => ({
  useCurrentUserContext: () => ({ currentUser }),
}));

vi.mock("../../data/CommunityOfExpertiseService", () => ({
  CommunityOfExpertiseService: { requestAccess: vi.fn(), rejectAccess: vi.fn(), findOne: vi.fn() },
}));

const community = (overrides: Record<string, any> = {}) =>
  ({
    id: "coe-1",
    name: "Community",
    members: [],
    managers: [],
    requesters: [],
    ...overrides,
  }) as any;

describe("CommunityAccessButtons", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("offers to request access when the user is neither a member nor a requester", () => {
    render(<CommunityAccessButtons communityOfExpertise={community()} />);

    expect(screen.getByTestId("community-request-access")).toBeInTheDocument();
  });

  it("shows the pending badge when the user already asked", () => {
    render(<CommunityAccessButtons communityOfExpertise={community({ requesters: [currentUser] })} />);

    expect(screen.getByTestId("community-request-pending")).toBeInTheDocument();
    expect(screen.queryByTestId("community-request-access")).not.toBeInTheDocument();
  });

  it("renders nothing for a member", () => {
    const { container } = render(
      <CommunityAccessButtons communityOfExpertise={community({ members: [currentUser] })} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("calls requestAccess and propagates the refreshed community", async () => {
    const refreshed = community({ requesters: [currentUser] });
    vi.mocked(CommunityOfExpertiseService.findOne).mockResolvedValue(refreshed);
    const propagateChanges = vi.fn();

    render(<CommunityAccessButtons communityOfExpertise={community()} propagateChanges={propagateChanges} />);

    fireEvent.click(screen.getByTestId("community-request-access"));

    await waitFor(() => expect(CommunityOfExpertiseService.requestAccess).toHaveBeenCalledWith({ id: "coe-1" }));
    await waitFor(() => expect(propagateChanges).toHaveBeenCalledWith(refreshed));
  });
});
