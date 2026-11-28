import { JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { ForbiddenException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { Mocked, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessCypher } from "../../access/access.cypher";
import { Cluster, ClusterDescriptor } from "../../cluster/entities/cluster";
import { ClusterTranslationsRepository } from "../repositories/cluster-translations.repository";
import { ClusterTranslationsService } from "./cluster-translations.service";

describe("ClusterTranslationsService", () => {
  let service: ClusterTranslationsService;
  let repository: Mocked<ClusterTranslationsRepository>;
  let jsonApiService: Mocked<JsonApiService>;

  const CLUSTER_ID = "cluster0-0001-4000-a000-0000000000001";
  const MOCK_RESPONSE = { data: { type: "clusters", id: CLUSTER_ID } };
  const cluster = (translation?: string): Cluster => ({ id: CLUSTER_ID, translation }) as Cluster;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClusterTranslationsService,
        {
          provide: ClusterTranslationsRepository,
          useValue: { userCan: vi.fn(), findById: vi.fn(), patch: vi.fn() },
        },
        {
          provide: JsonApiService,
          useValue: { buildSingle: vi.fn().mockResolvedValue(MOCK_RESPONSE), buildList: vi.fn() },
        },
        { provide: ClsService, useValue: { get: vi.fn() } },
      ],
    }).compile();

    service = module.get(ClusterTranslationsService);
    repository = module.get(ClusterTranslationsRepository) as Mocked<ClusterTranslationsRepository>;
    jsonApiService = module.get(JsonApiService) as Mocked<JsonApiService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("guards with AccessCypher.clusterManaged", async () => {
    repository.userCan.mockResolvedValue(true);
    repository.findById.mockResolvedValue(cluster());

    await service.patchTranslations({ id: CLUSTER_ID, language: "fr", fields: { name: "Amérique" } });

    expect(repository.userCan).toHaveBeenCalledWith({ id: CLUSTER_ID, predicate: AccessCypher.clusterManaged });
  });

  it("throws ForbiddenException when the user does not manage the cluster", async () => {
    repository.userCan.mockResolvedValue(false);

    await expect(
      service.patchTranslations({ id: CLUSTER_ID, language: "fr", fields: { name: "Amérique" } }),
    ).rejects.toThrow(ForbiddenException);
    expect(repository.patch).not.toHaveBeenCalled();
  });

  it("merges the new language into the stored translation map", async () => {
    repository.userCan.mockResolvedValue(true);
    repository.findById.mockResolvedValue(cluster(JSON.stringify({ es: { name: "América" } })));

    await service.patchTranslations({ id: CLUSTER_ID, language: "fr", fields: { name: "Amérique" } });

    const patched = repository.patch.mock.calls[0][0] as { id: string; translation: string };
    expect(patched.id).toBe(CLUSTER_ID);
    expect(JSON.parse(patched.translation)).toEqual({ es: { name: "América" }, fr: { name: "Amérique" } });
  });

  it("returns the reloaded cluster as JSON:API", async () => {
    repository.userCan.mockResolvedValue(true);
    const reloaded = cluster(JSON.stringify({ fr: {} }));
    repository.findById.mockResolvedValueOnce(cluster()).mockResolvedValueOnce(reloaded);

    const result = await service.patchTranslations({ id: CLUSTER_ID, language: "fr", fields: {} });

    expect(jsonApiService.buildSingle).toHaveBeenCalledWith(ClusterDescriptor.model, reloaded);
    expect(result).toEqual(MOCK_RESPONSE);
  });
});
