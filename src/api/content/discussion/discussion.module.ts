import {
  AuditModule,
  ChunkModule,
  ChunkerModule,
  GraphDescriptorRegistry,
  GraphModule,
  SummariserModule,
  TokenUsageModule,
  createWorkerProvider,
  modelRegistry,
} from "@carlonicora/nestjs-neo4jsonapi";
import { BullModule } from "@nestjs/bullmq";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { KNOWLEDGE_CHUNK_QUEUE_ID } from "../../../shared/knowledge.queues";
import { ArticleModule } from "../article/article.module";
import { DiscussionDescriptor } from "./entities/discussion";
import { DiscussionProcessor } from "./processors/discussion.processor";
import { DiscussionRepository } from "./repositories/discussion.repository";
import { DiscussionService } from "./services/discussion.service";

@Module({
  providers: [
    DiscussionDescriptor.model.serialiser,
    DiscussionRepository,
    DiscussionService,
    createWorkerProvider(DiscussionProcessor),
  ],
  exports: [DiscussionService, DiscussionRepository],
  imports: [
    ArticleModule,
    AuditModule,
    GraphModule,
    ChunkModule,
    ChunkerModule,
    SummariserModule,
    TokenUsageModule,
    BullModule.registerQueue({ name: KNOWLEDGE_CHUNK_QUEUE_ID }),
  ],
})
export class DiscussionModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly discussionService: DiscussionService,
  ) {}

  onModuleInit() {
    modelRegistry.register(DiscussionDescriptor.model);
    this.graphRegistry.register({
      descriptor: DiscussionDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.Discussion,
      service: this.discussionService,
    });
  }
}
