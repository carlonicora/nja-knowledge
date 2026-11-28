import { Modules, type ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";

/** The nine registry entries the knowledge screens read. The type and the registration check both derive from it. */
export const KNOWLEDGE_MODULE_NAMES = [
  "AccessRequest",
  "Article",
  "Cluster",
  "CommunityOfExpertise",
  "Discussion",
  "DiscussionReply",
  "Document",
  "ExpertiseSkill",
  "Taxonomy",
] as const;

export type KnowledgeModuleName = (typeof KNOWLEDGE_MODULE_NAMES)[number];

const NAMES: ReadonlySet<PropertyKey> = new Set<PropertyKey>(KNOWLEDGE_MODULE_NAMES);

/**
 * The nine knowledge registry entries, typed without the app's `AppModuleDefinitions`
 * augmentation. Each read goes to `Modules`; a name the app did not register fails on
 * first access with an error naming this package.
 */
export const KnowledgeModules = new Proxy({} as { readonly [K in KnowledgeModuleName]: ModuleWithPermissions }, {
  get(_target, prop) {
    if (!NAMES.has(prop)) return Reflect.get(Modules, prop);

    let module: unknown;
    try {
      module = Reflect.get(Modules, prop);
    } catch (cause) {
      throw new Error(`nja-knowledge: module "${String(prop)}" is not registered`, { cause });
    }
    if (!module) throw new Error(`nja-knowledge: module "${String(prop)}" is not registered`);
    return module;
  },
});
