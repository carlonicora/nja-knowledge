import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

import { errorToast } from "@carlonicora/nextjs-jsonapi/components";
import ContentStatusBar from "./ContentStatusBar";

vi.mock("@carlonicora/nextjs-jsonapi/components", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, errorToast: vi.fn() };
});

const actions = () => ({ propose: vi.fn(), approve: vi.fn(), reject: vi.fn() });

describe("ContentStatusBar", () => {
  afterEach(() => vi.clearAllMocks());

  it("shows the badge and only the propose button while the content is in the cluster", () => {
    const { propose, approve, reject } = actions();
    render(<ContentStatusBar status="cluster" propose={propose} approve={approve} reject={reject} />);

    expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.cluster");
    expect(screen.getByTestId("content-propose")).toBeInTheDocument();
    expect(screen.queryByTestId("content-approve")).not.toBeInTheDocument();
    expect(screen.queryByTestId("content-reject")).not.toBeInTheDocument();
  });

  it("shows approve and reject once the content is proposed, and no propose button", () => {
    const { propose, approve, reject } = actions();
    render(<ContentStatusBar status="proposed" propose={propose} approve={approve} reject={reject} />);

    expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.proposed");
    expect(screen.getByTestId("content-approve")).toBeInTheDocument();
    expect(screen.getByTestId("content-reject")).toBeInTheDocument();
    expect(screen.queryByTestId("content-propose")).not.toBeInTheDocument();
  });

  it("shows no workflow button once the content is knowledge", () => {
    const { propose, approve, reject } = actions();
    render(<ContentStatusBar status="knowledge" propose={propose} approve={approve} reject={reject} />);

    expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.knowledge");
    expect(screen.queryByTestId("content-propose")).not.toBeInTheDocument();
    expect(screen.queryByTestId("content-approve")).not.toBeInTheDocument();
  });

  it("calls propose, moves the badge to proposed and hands the updated entity back", async () => {
    const updated = { id: "doc-1" };
    const propose = vi.fn().mockResolvedValue(updated);
    const onChanged = vi.fn();

    render(
      <ContentStatusBar status="cluster" propose={propose} approve={vi.fn()} reject={vi.fn()} onChanged={onChanged} />,
    );

    fireEvent.click(screen.getByTestId("content-propose"));

    await waitFor(() => expect(propose).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith(updated));
    expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.proposed");
  });

  it("calls approve and moves the badge to knowledge", async () => {
    const approve = vi.fn().mockResolvedValue({ id: "doc-1" });
    render(<ContentStatusBar status="proposed" propose={vi.fn()} approve={approve} reject={vi.fn()} />);

    fireEvent.click(screen.getByTestId("content-approve"));

    await waitFor(() => expect(approve).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.knowledge"),
    );
  });

  it("calls reject and sends the badge back to the cluster", async () => {
    const reject = vi.fn().mockResolvedValue({ id: "doc-1" });
    render(<ContentStatusBar status="proposed" propose={vi.fn()} approve={vi.fn()} reject={reject} />);

    fireEvent.click(screen.getByTestId("content-reject"));

    await waitFor(() => expect(reject).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.cluster"),
    );
  });

  it("rolls the optimistic badge back and toasts when the API refuses (403)", async () => {
    const propose = vi.fn().mockRejectedValue(new Error("Forbidden"));
    render(<ContentStatusBar status="cluster" propose={propose} approve={vi.fn()} reject={vi.fn()} />);

    fireEvent.click(screen.getByTestId("content-propose"));

    await waitFor(() => expect(errorToast).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("content-status-badge")).toHaveTextContent("features.content.status.cluster");
    expect(screen.getByTestId("content-propose")).toBeInTheDocument();
  });
});
