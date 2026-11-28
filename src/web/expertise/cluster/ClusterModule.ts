import { Cluster } from "./data/Cluster";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { GlobeIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const ClusterModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "clusters",
    model: Cluster,
    moduleId: KNOWLEDGE_MODULE_IDS.Cluster,
    icon: GlobeIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [createJsonApiInclusion("clusters", [`name`, `description`, `isGlobal`, `translation`])],
      },
    },
  });
