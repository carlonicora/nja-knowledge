import { Discussion } from "./data/Discussion";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { MessageSquareIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const DiscussionModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "discussions",
    model: Discussion,
    moduleId: KNOWLEDGE_MODULE_IDS.Discussion,
    icon: MessageSquareIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [
          createJsonApiInclusion("discussions", [
            `name`,
            // Same as ArticleModule: DiscussionContent renders `content` and
            // `abstract`, and DiscussionEditor round-trips both.
            `content`,
            `abstract`,
            `tldr`,
            `aiStatus`,
            `language`,
            `status`,
            `translation`,
            `abstractTranslation`,
            `tldrTranslation`,
          ]),
        ],
      },
    },
  });
