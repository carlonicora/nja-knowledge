import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../containers/AccessRequestListContainer", () => ({ default: () => <div data-testid="list-container" /> }));

import { AccessRequestListScreen } from "./AccessRequestListScreen";

describe("AccessRequest screens", () => {
  it("list screen mounts the list container", () => {
    render(<AccessRequestListScreen />);

    expect(screen.getByTestId("list-container")).toBeInTheDocument();
  });
});
