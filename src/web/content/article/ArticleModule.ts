import { Article } from "./data/Article";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { NotebookIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const ArticleModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "articles",
    model: Article,
    moduleId: KNOWLEDGE_MODULE_IDS.Article,
    icon: NotebookIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [
          createJsonApiInclusion("articles", [
            `name`,
            // `content` and `abstract` are what ArticleContent renders and what
            // ArticleEditor seeds its BlockNote fields with; leaving them out of
            // the sparse fieldset renders an empty page and lets an edit wipe them.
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
