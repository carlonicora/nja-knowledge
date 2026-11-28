import { describe, expect, it } from "vitest";
import { KNOWLEDGE_CONTENT_TYPES } from "../../../shared/knowledge.queues";
import { CONTENT_ACCESS_PREDICATES } from "./content-access-predicates";

describe("CONTENT_ACCESS_PREDICATES", () => {
  it("guards every configured content type, so no label reaches /contents unfiltered", () => {
    const types = KNOWLEDGE_CONTENT_TYPES;
    expect(types.length).toBeGreaterThan(0);
    for (const label of types) expect(CONTENT_ACCESS_PREDICATES[label]).toBeTruthy();
  });

  it("filters on the caller and the content alias", () => {
    for (const predicate of Object.values(CONTENT_ACCESS_PREDICATES)) {
      expect(predicate).toContain("$currentUserId");
      expect(predicate).toMatch(/\(content\)|content\./);
    }
  });
});
