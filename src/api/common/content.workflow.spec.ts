import { BadRequestException } from "@nestjs/common";
import { ContentStatus } from "../../shared";
import { describe, expect, it } from "vitest";
import { nextStatus } from "./content.workflow";

describe("nextStatus", () => {
  it("proposes a cluster content", () => {
    expect(nextStatus("propose", ContentStatus.cluster)).toBe(ContentStatus.proposed);
  });

  it("approves a proposed content into knowledge", () => {
    expect(nextStatus("approve", ContentStatus.proposed)).toBe(ContentStatus.knowledge);
  });

  it("rejects a proposed or knowledge content back to cluster", () => {
    expect(nextStatus("reject", ContentStatus.proposed)).toBe(ContentStatus.cluster);
    expect(nextStatus("reject", ContentStatus.knowledge)).toBe(ContentStatus.cluster);
  });

  it("refuses transitions that are not allowed", () => {
    expect(() => nextStatus("propose", ContentStatus.proposed)).toThrow(BadRequestException);
    expect(() => nextStatus("approve", ContentStatus.cluster)).toThrow(BadRequestException);
    expect(() => nextStatus("reject", ContentStatus.cluster)).toThrow(BadRequestException);
  });
});
