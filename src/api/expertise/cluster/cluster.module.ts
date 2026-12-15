import { AuditModule, GraphDescriptorRegistry, GraphModule, modelRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { ClusterDescriptor } from "./entities/cluster";
import { ClusterRepository } from "./repositories/cluster.repository";
import { ClusterService } from "./services/cluster.service";

@Module({
  providers: [ClusterDescriptor.model.serialiser, ClusterRepository, ClusterService],
  exports: [ClusterService],
  imports: [AuditModule, GraphModule],
})
export class ClusterModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly clusterService: ClusterService,
  ) {}

  onModuleInit() {
    modelRegistry.register(ClusterDescriptor.model);
    this.graphRegistry.register({
      descriptor: ClusterDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.Cluster,
      service: this.clusterService,
    });
  }
}
