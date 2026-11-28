import { Skill } from "./data/Skill";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { AwardIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const SkillModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "expertise-skills",
    model: Skill,
    moduleId: KNOWLEDGE_MODULE_IDS.ExpertiseSkill,
    icon: AwardIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [createJsonApiInclusion("expertise-skills", [`name`, `description`, `image`, `translation`])],
      },
    },
  });
