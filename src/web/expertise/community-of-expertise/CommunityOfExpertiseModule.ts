import { CommunityOfExpertise } from "./data/CommunityOfExpertise";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { CompassIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const CommunityOfExpertiseModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "communities-of-expertise",
    model: CommunityOfExpertise,
    moduleId: KNOWLEDGE_MODULE_IDS.CommunityOfExpertise,
    icon: CompassIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [createJsonApiInclusion("communities-of-expertise", [`name`, `description`, `image`, `translation`])],
      },
    },
  });
