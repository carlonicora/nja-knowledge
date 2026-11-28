import { JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { beforeEach, describe, expect, it, Mocked, vi } from "vitest";
import { AccessRequestService } from "./access-request.service";
import { AccessRequestDescriptor } from "../entities/access-request";
import { AccessRequestRepository } from "../repositories/access-request.repository";

describe("AccessRequestService", () => {
  let service: AccessRequestService;
  let repository: Mocked<AccessRequestRepository>;
  let jsonApiService: Mocked<JsonApiService>;

  const MOCK_ACCESS_REQUEST = {
    id: "cluster0:user0000",
    targetType: "Cluster",
    targetId: "cluster0",
    targetName: "Global",
    userId: "user0000",
    userName: "Ada",
  };

  const MOCK_LIST = { data: [{ type: "access-requests", id: MOCK_ACCESS_REQUEST.id }], meta: { total: 1 } };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccessRequestService,
        { provide: AccessRequestRepository, useValue: { findPendingForManager: vi.fn() } },
        { provide: JsonApiService, useValue: { buildList: vi.fn(), buildSingle: vi.fn() } },
        { provide: ClsService, useValue: { get: vi.fn() } },
      ],
    }).compile();

    service = module.get<AccessRequestService>(AccessRequestService);
    repository = module.get<AccessRequestRepository>(AccessRequestRepository) as Mocked<AccessRequestRepository>;
    jsonApiService = module.get<JsonApiService>(JsonApiService) as Mocked<JsonApiService>;
  });

  describe("findPending", () => {
    it("paginates the repository query and builds a JSON:API list", async () => {
      repository.findPendingForManager.mockResolvedValue([MOCK_ACCESS_REQUEST] as any);
      jsonApiService.buildList.mockResolvedValue(MOCK_LIST as any);

      const result = await service.findPending({ query: {} });

      expect(repository.findPendingForManager).toHaveBeenCalledWith(
        expect.objectContaining({ cursor: expect.anything() }),
      );
      expect(jsonApiService.buildList).toHaveBeenCalledWith(
        AccessRequestDescriptor.model,
        [MOCK_ACCESS_REQUEST],
        expect.anything(),
      );
      expect(result).toEqual(MOCK_LIST);
    });

    it("returns an empty list when nothing is pending", async () => {
      repository.findPendingForManager.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } } as any);

      await expect(service.findPending({ query: {} })).resolves.toEqual({ data: [], meta: { total: 0 } });
    });
  });
});
