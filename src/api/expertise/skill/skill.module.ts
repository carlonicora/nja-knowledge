import {
  AuditModule,
  GraphDescriptorRegistry,
  GraphModule,
  S3Module,
  modelRegistry,
} from "@carlonicora/nestjs-neo4jsonapi";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { SkillDescriptor } from "./entities/skill";
import { SkillRepository } from "./repositories/skill.repository";
import { SkillService } from "./services/skill.service";

@Module({
  providers: [SkillDescriptor.model.serialiser, SkillRepository, SkillService],
  exports: [SkillService],
  imports: [AuditModule, S3Module, GraphModule],
})
export class SkillModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly skillService: SkillService,
  ) {}

  onModuleInit() {
    modelRegistry.register(SkillDescriptor.model);
    this.graphRegistry.register({
      descriptor: SkillDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.ExpertiseSkill,
      service: this.skillService,
    });
  }
}
