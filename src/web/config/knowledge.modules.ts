/** Options every knowledge module factory takes. Without `feature` the module has no feature; without
 *  `pageUrl` the package renders no link to that module's page. */
export interface KnowledgeModuleOptions {
  feature?: string;
  pageUrl?: string;
}
