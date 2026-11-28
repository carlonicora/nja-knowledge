import { Document } from "./data/Document";
import { createJsonApiInclusion } from "@carlonicora/nextjs-jsonapi/core";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { FileTextIcon } from "lucide-react";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";

export const DocumentModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    pageUrl: options.pageUrl,
    name: "documents",
    model: Document,
    moduleId: KNOWLEDGE_MODULE_IDS.Document,
    icon: FileTextIcon,
    feature: options.feature,
    inclusions: {
      lists: {
        fields: [
          createJsonApiInclusion("documents", [
            `name`,
            `url`,
            // `abstract` is the document's main body on the detail page and the
            // value DocumentUploadEditor seeds its BlockNote field with; without
            // it in the sparse fieldset the page renders empty and a PUT wipes it.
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
