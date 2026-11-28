import { modelRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { Module, OnModuleInit } from "@nestjs/common";
import { AccessRequestDescriptor } from "./entities/access-request";
import { AccessRequestRepository } from "./repositories/access-request.repository";
import {
  AccessRequestClusterRepository,
  AccessRequestCommunityOfExpertiseRepository,
} from "./repositories/access-request-target.repository";
import { AccessRequestService } from "./services/access-request.service";

/**
 * Read-only projection feature — no `graphRegistry.register`, no `ModuleId`:
 * there is no AccessRequest node to expose to RBAC or the graph catalog. Only
 * the model is registered so the serialiser can resolve it (same as SearchModule).
 */
@Module({
  providers: [
    AccessRequestDescriptor.model.serialiser,
    AccessRequestClusterRepository,
    AccessRequestCommunityOfExpertiseRepository,
    AccessRequestRepository,
    AccessRequestService,
  ],
  exports: [AccessRequestService],
})
export class AccessRequestModule implements OnModuleInit {
  onModuleInit() {
    modelRegistry.register(AccessRequestDescriptor.model);
  }
}
