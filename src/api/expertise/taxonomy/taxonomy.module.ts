import { AuditModule, GraphDescriptorRegistry, GraphModule, modelRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { TaxonomyDescriptor } from "./entities/taxonomy";
import { TaxonomyRepository } from "./repositories/taxonomy.repository";
import { TaxonomyService } from "./services/taxonomy.service";

@Module({
  providers: [TaxonomyDescriptor.model.serialiser, TaxonomyRepository, TaxonomyService],
  exports: [TaxonomyService],
  imports: [AuditModule, GraphModule],
})
export class TaxonomyModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly taxonomyService: TaxonomyService,
  ) {}

  onModuleInit() {
    modelRegistry.register(TaxonomyDescriptor.model);
    this.graphRegistry.register({
      descriptor: TaxonomyDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.Taxonomy,
      service: this.taxonomyService,
    });
  }
}
