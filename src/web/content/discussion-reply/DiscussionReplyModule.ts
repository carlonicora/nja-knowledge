import { DiscussionReply } from "./data/DiscussionReply";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { MessageSquareIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const DiscussionReplyModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "discussion-replies",
    model: DiscussionReply,
    moduleId: KNOWLEDGE_MODULE_IDS.DiscussionReply,
    icon: MessageSquareIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [createJsonApiInclusion("discussion-replies", [`translation`])],
      },
    },
  });
