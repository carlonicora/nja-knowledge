import {
  AuditModule,
  GraphDescriptorRegistry,
  GraphModule,
  S3Module,
  modelRegistry,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { CommunityOfExpertiseDescriptor } from "./entities/community-of-expertise";
import { CommunityOfExpertiseRepository } from "./repositories/community-of-expertise.repository";
import { CommunityOfExpertiseService } from "./services/community-of-expertise.service";

@Module({
  providers: [
    CommunityOfExpertiseDescriptor.model.serialiser,
    CommunityOfExpertiseRepository,
    CommunityOfExpertiseService,
  ],
  exports: [CommunityOfExpertiseService],
  imports: [AuditModule, S3Module, GraphModule],
})
export class CommunityOfExpertiseModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly communityOfExpertiseService: CommunityOfExpertiseService,
  ) {}

  onModuleInit() {
    modelRegistry.register(CommunityOfExpertiseDescriptor.model);
    this.graphRegistry.register({
      descriptor: CommunityOfExpertiseDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.CommunityOfExpertise,
      service: this.communityOfExpertiseService,
    });
  }
}
