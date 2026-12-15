import { AuditModule, GraphDescriptorRegistry, GraphModule, modelRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { Module, OnModuleInit } from "@nestjs/common";
import { KNOWLEDGE_MODULE_IDS } from "../../../shared/knowledge.module.ids";
import { DiscussionModule } from "../discussion/discussion.module";
import { DiscussionReplyDescriptor } from "./entities/discussion-reply";
import { DiscussionReplyRepository } from "./repositories/discussion-reply.repository";
import { DiscussionReplyService } from "./services/discussion-reply.service";

@Module({
  providers: [DiscussionReplyDescriptor.model.serialiser, DiscussionReplyRepository, DiscussionReplyService],
  exports: [DiscussionReplyService],
  imports: [AuditModule, GraphModule, DiscussionModule],
})
export class DiscussionReplyModule implements OnModuleInit {
  constructor(
    private readonly graphRegistry: GraphDescriptorRegistry,
    private readonly discussionReplyService: DiscussionReplyService,
  ) {}

  onModuleInit() {
    modelRegistry.register(DiscussionReplyDescriptor.model);
    this.graphRegistry.register({
      descriptor: DiscussionReplyDescriptor,
      moduleId: KNOWLEDGE_MODULE_IDS.DiscussionReply,
      service: this.discussionReplyService,
    });
  }
}
