import { Taxonomy } from "./data/Taxonomy";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { TagsIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const TaxonomyModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "taxonomies",
    model: Taxonomy,
    moduleId: KNOWLEDGE_MODULE_IDS.Taxonomy,
    icon: TagsIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [createJsonApiInclusion("taxonomies", [`name`, `description`, `translation`])],
      },
    },
  });
