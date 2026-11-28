import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@carlonicora/nextjs-jsonapi/components", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, errorToast: vi.fn() };
});

vi.mock("../../discussion/data/DiscussionService", () => ({
  DiscussionService: { approveReply: vi.fn() },
}));

import { errorToast } from "@carlonicora/nextjs-jsonapi/components";
import { DiscussionService } from "../../discussion/data/DiscussionService";
import ReplyApproveButton from "./ReplyApproveButton";

const reply = (approvedReply?: boolean) =>
  ({ id: "rep-1", discussion: approvedReply === undefined ? undefined : { id: "dis-1", approvedReply } }) as any;

describe("ReplyApproveButton", () => {
  afterEach(() => vi.clearAllMocks());

  it("offers the approve control when the reply is not the approved answer", () => {
    render(<ReplyApproveButton discussionId="dis-1" reply={reply(false)} />);

    expect(screen.getByTestId("reply-approve")).toHaveTextContent("features.discussionreply.actions.approve");
    expect(screen.queryByTestId("reply-approved-badge")).not.toBeInTheDocument();
  });

  it("shows the approved-answer badge instead of the button when the edge is already set", () => {
    render(<ReplyApproveButton discussionId="dis-1" reply={reply(true)} />);

    expect(screen.getByTestId("reply-approved-badge")).toHaveTextContent("features.discussionreply.approved");
    expect(screen.queryByTestId("reply-approve")).not.toBeInTheDocument();
  });

  it("still offers the control when the reply carries no discussion edge", () => {
    render(<ReplyApproveButton discussionId="dis-1" reply={reply()} />);

    expect(screen.getByTestId("reply-approve")).toBeInTheDocument();
  });

  it("calls DiscussionService.approveReply with the discussion and reply ids, then shows the badge", async () => {
    vi.mocked(DiscussionService.approveReply).mockResolvedValue({} as any);
    const onApproved = vi.fn();

    render(<ReplyApproveButton discussionId="dis-1" reply={reply(false)} onApproved={onApproved} />);
    fireEvent.click(screen.getByTestId("reply-approve"));

    await waitFor(() => expect(DiscussionService.approveReply).toHaveBeenCalledWith({ id: "dis-1", replyId: "rep-1" }));
    await waitFor(() => expect(onApproved).toHaveBeenCalledWith("rep-1"));
    expect(screen.getByTestId("reply-approved-badge")).toBeInTheDocument();
  });

  it("rolls the optimistic badge back and toasts when the API refuses", async () => {
    vi.mocked(DiscussionService.approveReply).mockRejectedValue(new Error("Forbidden"));

    render(<ReplyApproveButton discussionId="dis-1" reply={reply(false)} />);
    fireEvent.click(screen.getByTestId("reply-approve"));

    await waitFor(() => expect(errorToast).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("reply-approve")).toBeInTheDocument();
    expect(screen.queryByTestId("reply-approved-badge")).not.toBeInTheDocument();
  });
});
