import type { ModuleWithPermissions } from "@carlonicora/nextjs-jsonapi/core";

declare module "@carlonicora/nextjs-jsonapi/core" {
  interface AppModuleDefinitions {
    Training: ModuleWithPermissions;
  }
}
