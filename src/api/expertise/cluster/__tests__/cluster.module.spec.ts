import { EntityServiceRegistry, GraphDescriptorRegistry, modelRegistry } from "@carlonicora/nestjs-neo4jsonapi";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClusterModule } from "../cluster.module";
import { ClusterDescriptor } from "../entities/cluster";
import { ClusterService } from "../services/cluster.service";

describe("ClusterModule", () => {
  beforeEach(() => {
    vi.spyOn(modelRegistry, "register").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("registers ClusterService as the service for clusters", () => {
    const entityServices = new EntityServiceRegistry();
    const graphRegistry = new GraphDescriptorRegistry(entityServices);
    const clusterService = Object.create(ClusterService.prototype) as ClusterService;
    (clusterService as any).model = ClusterDescriptor.model;

    new ClusterModule(graphRegistry, clusterService).onModuleInit();

    expect(entityServices.get("clusters")).toBe(clusterService);
  });
});
