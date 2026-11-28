import { KNOWLEDGE_MODULE_IDS } from "../shared/knowledge.module.ids";

/** One seed query; structurally a library `MigrationInterface`, so an app spreads it into its `migration` array. */
export type KnowledgeSeedQuery = { query: string; queryParams: Record<string, unknown> };

/** The module seed query (`moduleQuery` of the source app's migration queries), copied verbatim. */
export const KNOWLEDGE_MODULE_SEED_QUERY = `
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

/** Full starting permissions (the literal values of the library's `Action` enum); the app's permission file sets the grants. */
const FULL_PERMISSIONS = JSON.stringify([
  { type: "read", value: true },
  { type: "create", value: true },
  { type: "update", value: true },
  { type: "delete", value: true },
]);

/** The eight knowledge module nodes, all in the given feature. */
export function knowledgeModuleSeedQueries(params: { featureId: string }): KnowledgeSeedQuery[] {
  return Object.entries(KNOWLEDGE_MODULE_IDS).map(([moduleName, moduleId]) => ({
    query: KNOWLEDGE_MODULE_SEED_QUERY,
    queryParams: {
      moduleId,
      moduleName,
      featureId: params.featureId,
      permissions: FULL_PERMISSIONS,
    },
  }));
}
