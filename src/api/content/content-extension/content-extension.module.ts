import { Module } from "@nestjs/common";
import { ContentExtensionRepository } from "./repositories/content-extension.repository";
import { ContentExtensionService } from "./services/content-extension.service";

/**
 * The Content view (spec §5.2, C4) — two read-only projections over
 * Article | Discussion | Document | DiscussionReply. No entity of its own: the
 * model comes from the framework registry via `getContentModel()`, and
 * `ContentCypherService` from the global `ContentModule.forRoot()` the bootstrap installs.
 */
@Module({
  providers: [ContentExtensionRepository, ContentExtensionService],
  exports: [ContentExtensionService],
})
export class ContentExtensionModule {}
