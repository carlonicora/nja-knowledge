import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ClusterService } from "../../data/ClusterService";
import { AddUserToClusterDialog } from "./AddUserToClusterDialog";

vi.mock("../../data/ClusterService", () => ({
  ClusterService: { addMember: vi.fn().mockResolvedValue(undefined), addManager: vi.fn().mockResolvedValue(undefined) },
}));

// `Modules.User` resolves through the registry, which needs a bootstrapper outside the app;
// pin the one module the dialog reads (pattern: wyrdli Clue.spec.ts).
vi.mock("@carlonicora/nextjs-jsonapi/core", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, Modules: { User: { name: "users" } }, UserService: { findMany: vi.fn().mockResolvedValue([]) } };
});

// The user picker is the package EntitySelector (a searching combobox); stub it to a
// button that selects a fixed user so the submit path can be exercised.
vi.mock("@carlonicora/nextjs-jsonapi/components", async () => {
  const actual = await vi.importActual<any>("@carlonicora/nextjs-jsonapi/components");
  return {
    ...actual,
    EntitySelector: ({ id, form }: { id: string; form: any }) => (
      <button type="button" data-testid="pick-user" onClick={() => form.setValue(id, { id: "user-9", name: "Grace" })}>
        pick
      </button>
    ),
  };
});

describe("AddUserToClusterDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("adds a member through POST clusters/:id/members/:userId and reports success", async () => {
    const onSuccess = vi.fn();
    render(
      <AddUserToClusterDialog clusterId="cluster-1" variant="members" existingUserIds={[]} onSuccess={onSuccess} />,
    );

    fireEvent.click(screen.getByTestId("cluster-add-members"));
    fireEvent.click(await screen.findByTestId("pick-user"));
    fireEvent.click(screen.getByTestId("cluster-add-members-submit"));

    await waitFor(() => expect(ClusterService.addMember).toHaveBeenCalledWith({ id: "cluster-1", userId: "user-9" }));
    expect(ClusterService.addManager).not.toHaveBeenCalled();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it("adds a manager through POST clusters/:id/managers/:userId", async () => {
    render(
      <AddUserToClusterDialog clusterId="cluster-1" variant="managers" existingUserIds={[]} onSuccess={vi.fn()} />,
    );

    fireEvent.click(screen.getByTestId("cluster-add-managers"));
    fireEvent.click(await screen.findByTestId("pick-user"));
    fireEvent.click(screen.getByTestId("cluster-add-managers-submit"));

    await waitFor(() => expect(ClusterService.addManager).toHaveBeenCalledWith({ id: "cluster-1", userId: "user-9" }));
    expect(ClusterService.addMember).not.toHaveBeenCalled();
  });

  it("does nothing on submit when no user was picked", async () => {
    render(<AddUserToClusterDialog clusterId="cluster-1" variant="members" existingUserIds={[]} onSuccess={vi.fn()} />);

    fireEvent.click(screen.getByTestId("cluster-add-members"));
    fireEvent.click(await screen.findByTestId("cluster-add-members-submit"));

    await waitFor(() => expect(screen.getByTestId("cluster-add-members-submit")).toBeInTheDocument());
    expect(ClusterService.addMember).not.toHaveBeenCalled();
  });
});
