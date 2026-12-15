import {
  AuditModule,
  ChunkModule,
  ChunkerModule,
  GraphDescriptorRegistry,
  GraphModule,
  S3Module,
  SummariserModule,
  TokenUsageModule,
  createWorkerProvider,
  modelRegistry,
} from "@carlonicora/nestjs-neo4jsonapi";
import { BullModule } from "@nestjs/bullmq";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { KNOWLEDGE_CHUNK_QUEUE_ID } from "../../../shared/knowledge.queues";
import { DocumentDescriptor } from "./entities/document";
import { DocumentProcessor } from "./processors/document.processor";
import { DocumentRepository } from "./repositories/document.repository";
import { DocumentService } from "./services/document.service";

@Module({
  providers: [
    DocumentDescriptor.model.serialiser,
    DocumentRepository,
    DocumentService,
    createWorkerProvider(DocumentProcessor),
  ],
  exports: [DocumentService, DocumentRepository],
  imports: [
    AuditModule,
    S3Module,
    GraphModule,
    ChunkModule,
    ChunkerModule,
    SummariserModule,
    TokenUsageModule,
    BullModule.registerQueue({ name: KNOWLEDGE_CHUNK_QUEUE_ID }),
  ],
})
export class DocumentModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly documentService: DocumentService,
  ) {}

  onModuleInit() {
    modelRegistry.register(DocumentDescriptor.model);
    this.graphRegistry.register({
      descriptor: DocumentDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.Document,
      service: this.documentService,
    });
  }
}
