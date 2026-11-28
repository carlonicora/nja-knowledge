import { describe, expect, it, vi } from "vitest";
import { decorateMethod } from "./decorate";

describe("decorateMethod", () => {
  it("applies each decorator to the handler", () => {
    class Target {
      handler() {
        return "ok";
      }
    }
    const decorator = vi.fn();

    decorateMethod(Target, "handler", [decorator]);

    expect(decorator).toHaveBeenCalledWith(
      Target.prototype,
      "handler",
      expect.objectContaining({ value: expect.any(Function) }),
    );
  });
});
