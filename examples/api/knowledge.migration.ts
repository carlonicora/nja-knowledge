import type { MigrationInterface } from "@carlonicora/nestjs-neo4jsonapi";
import { knowledgeModuleSeedQueries } from "@carlonicora/nja-knowledge/seed";
import { CORE_FEATURE_ID } from "src/config/feature.ids";

export const migration: MigrationInterface[] = knowledgeModuleSeedQueries({ featureId: CORE_FEATURE_ID });
