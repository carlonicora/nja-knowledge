import { ModuleACL } from "@carlonicora/nestjs-neo4jsonapi";
import { KNOWLEDGE_MODULE_IDS, KnowledgeModule } from "@carlonicora/nja-knowledge/api";
import { Module } from "@nestjs/common";

@Module({
  imports: [
    KnowledgeModule.forRoot({
      decorators: {
        article: { controller: [ModuleACL({ module: KNOWLEDGE_MODULE_IDS.Article })] },
      },
    }),
  ],
})
export class FeaturesModule {}
