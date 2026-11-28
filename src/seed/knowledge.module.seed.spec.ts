import * as fs from "fs";
import * as path from "path";
import { describe, expect, it } from "vitest";
import { KNOWLEDGE_MODULE_IDS } from "../shared";
import { KNOWLEDGE_MODULE_SEED_QUERY, knowledgeModuleSeedQueries } from "../seed";

// phlow's `moduleQuery` (apps/api/src/neo4j.migrations/queries/migration.queries.ts), byte for byte.
const PHLOW_MODULE_QUERY = `
    MERGE (module:Module {id: $moduleId})
    ON CREATE SET 
        module.name=$moduleName, 
        module.permissions = $permissions,
        module.createdAt = datetime(), 
        module.updatedAt = datetime()
    ON MATCH SET 
        module.name = $moduleName,
        module.updatedAt = CASE WHEN module.permissions <> $permissions THEN datetime() ELSE module.updatedAt END,
        module.permissions = CASE WHEN module.permissions <> $permissions THEN $permissions ELSE module.permissions END
    WITH module

    MATCH (feature:Feature) WHERE $featureId IS NOT NULL AND feature.id = $featureId
    WITH module, feature
    WHERE feature IS NOT NULL
    MERGE (module)-[:IN_FEATURE]->(feature)
`;

const FULL_PERMISSIONS = JSON.stringify([
  { type: "read", value: true },
  { type: "create", value: true },
  { type: "update", value: true },
  { type: "delete", value: true },
]);

describe("knowledgeModuleSeedQueries", () => {
  it("merges eight Module nodes under the feature", () => {
    const queries = knowledgeModuleSeedQueries({ featureId: "f1" });

    expect(queries).toHaveLength(8);
    expect(queries.every((entry) => entry.query === KNOWLEDGE_MODULE_SEED_QUERY)).toBe(true);
    expect(KNOWLEDGE_MODULE_SEED_QUERY).toBe(PHLOW_MODULE_QUERY);
    expect(queries.map((entry) => entry.queryParams.moduleId)).toEqual(Object.values(KNOWLEDGE_MODULE_IDS));
    expect(queries.map((entry) => entry.queryParams.moduleName)).toEqual([
      "Cluster",
      "CommunityOfExpertise",
      "Taxonomy",
      "ExpertiseSkill",
      "Document",
      "Article",
      "Discussion",
      "DiscussionReply",
    ]);
    for (const entry of queries) {
      expect(entry.queryParams.featureId).toBe("f1");
      expect(entry.queryParams.permissions).toBe(FULL_PERMISSIONS);
      expect(Object.keys(entry.queryParams).sort()).toEqual(["featureId", "moduleId", "moduleName", "permissions"]);
    }
  });

  it("writes no isCore", () => {
    expect(KNOWLEDGE_MODULE_SEED_QUERY).not.toContain("isCore");
  });

  it("merges the module and its feature edge, and touches no role", () => {
    expect(KNOWLEDGE_MODULE_SEED_QUERY).toContain("MERGE (module:Module {id: $moduleId})");
    expect(KNOWLEDGE_MODULE_SEED_QUERY).toContain("MERGE (module)-[:IN_FEATURE]->(feature)");
    expect(KNOWLEDGE_MODULE_SEED_QUERY).not.toContain("Role");
    expect(KNOWLEDGE_MODULE_SEED_QUERY).not.toContain("HAS_PERMISSIONS");
  });

  it("imports nothing from either library", () => {
    for (const file of ["knowledge.module.seed.ts", "index.ts"]) {
      const source = fs.readFileSync(path.resolve(__dirname, file), "utf8");
      expect(source).not.toContain("@carlonicora/");
    }
  });
});
