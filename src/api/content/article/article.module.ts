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
import { ArticleDescriptor } from "./entities/article";
import { ArticleProcessor } from "./processors/article.processor";
import { ArticleRepository } from "./repositories/article.repository";
import { ArticleService } from "./services/article.service";

@Module({
  providers: [
    ArticleDescriptor.model.serialiser,
    ArticleRepository,
    ArticleService,
    createWorkerProvider(ArticleProcessor),
  ],
  exports: [ArticleService, ArticleRepository],
  imports: [
    AuditModule,
    GraphModule,
    ChunkModule,
    ChunkerModule,
    SummariserModule,
    TokenUsageModule,
    BullModule.registerQueue({ name: KNOWLEDGE_CHUNK_QUEUE_ID }),
  ],
})
export class ArticleModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly articleService: ArticleService,
  ) {}

  onModuleInit() {
    modelRegistry.register(ArticleDescriptor.model);
    this.graphRegistry.register({
      descriptor: ArticleDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.Article,
      service: this.articleService,
    });
  }
}
