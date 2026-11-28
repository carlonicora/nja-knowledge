import { AccessRequest } from "./data/AccessRequest";
import { ModuleFactory } from "@carlonicora/nextjs-jsonapi/core";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import type { KnowledgeModuleOptions } from "../../config/knowledge.modules";
import { InboxIcon } from "lucide-react";

/**
 * The manager inbox is a read-only projection over `REQUESTED_ACCESS_TO`, not an
 * entity: it has no RBAC row of its own. It borrows the Cluster module id so the
 * app's path permission check and the page gate resolve
 * to the same permission (`Modules.Cluster`, read). The registry never looks a
 * module up by `moduleId`, so sharing the id is safe.
 */
export const AccessRequestModule = (factory: ModuleFactory, options: KnowledgeModuleOptions = {}) =>
  factory({
    moduleId: KNOWLEDGE_MODULE_IDS.Cluster,
    pageUrl: options.pageUrl,
    name: "access-requests",
    model: AccessRequest,
    icon: InboxIcon,
    feature: options.feature,
    identifier: ["targetName"],
  });
