import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { BadRequestException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { ClusterService } from "./cluster.service";
import { ClusterRepository } from "../repositories/cluster.repository";
import { Cluster, ClusterDescriptor } from "../entities/cluster";
import { AccessCypher } from "../../access/access.cypher";
import { AbstractService, AuditService, JsonApiService, Company } from "@carlonicora/nestjs-neo4jsonapi";

describe("ClusterService", () => {
  let service: ClusterService;
  let repository: Mocked<ClusterRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    parentId: "cluster0-0001-4000-a000-0000000000001",
    memberId: "user0000-0001-4000-a000-0000000000001",
    managerId: "user0000-0001-4000-a000-0000000000001",
    requesterId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_CLUSTER = {
    id: TEST_IDS.clusterId,
    type: "clusters",
    name: "test-name",
    description: "test-description",
    isGlobal: true,
    translation: "test-translation",
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  } as Cluster;

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "clusters",
      id: TEST_IDS.clusterId,
      attributes: MOCK_CLUSTER,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "clusters",
        id: TEST_IDS.clusterId,
        attributes: MOCK_CLUSTER,
      },
    ],
    meta: {
      total: 1,
    },
  };

  beforeEach(async () => {
    const mockRepository = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      findByRelated: vi.fn(),
      addToRelationship: vi.fn(),
      removeFromRelationship: vi.fn(),
      // Cluster-specific repository surface (Task 1). The permissive defaults keep
      // the generated CRUD specs meaningful — each bespoke spec below overrides
      // the one flag it is about.
      ensureGlobal: vi.fn().mockResolvedValue(undefined),
      findDirectory: vi.fn().mockResolvedValue([]),
      userCan: vi.fn().mockResolvedValue(true),
      isGlobal: vi.fn().mockResolvedValue(false),
      wouldCycle: vi.fn().mockResolvedValue(false),
      setUserEdge: vi.fn().mockResolvedValue(undefined),
      deleteUserEdge: vi.fn().mockResolvedValue(undefined),
    };

    const mockJsonApiService = {
      buildSingle: vi.fn(),
      buildList: vi.fn(),
    };

    const mockClsService = {
      get: vi.fn(),
      set: vi.fn(),
    };

    const mockAuditService = {
      logCreate: vi.fn(),
      logRead: vi.fn(),
      logUpdate: vi.fn(),
      logDelete: vi.fn(),
      findByEntity: vi.fn(),
      findByUser: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClusterService,
        {
          provide: ClusterRepository,
          useValue: mockRepository,
        },
        {
          provide: JsonApiService,
          useValue: mockJsonApiService,
        },
        {
          provide: ClsService,
          useValue: mockClsService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
      ],
    }).compile();

    service = module.get<ClusterService>(ClusterService);
    repository = module.get<ClusterRepository>(ClusterRepository) as Mocked<ClusterRepository>;
    jsonApiService = module.get<JsonApiService>(JsonApiService) as Mocked<JsonApiService>;
    clsService = module.get<ClsService>(ClsService) as Mocked<ClsService>;

    // Default CLS context
    clsService.get.mockImplementation((key: string) => {
      if (key === "userId") return TEST_IDS.userId;
      if (key === "companyId") return TEST_IDS.companyId;
      return undefined;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("find", () => {
    it("should return a list of cluster entities", async () => {
      repository.find.mockResolvedValue([MOCK_CLUSTER]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.find({ query: {} });

      expect(repository.find).toHaveBeenCalled();
      expect(jsonApiService.buildList).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to repository", async () => {
      repository.find.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      await service.find({ query: {}, term: "search-term" });

      expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass the validated sort to repository", async () => {
      repository.find.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      await service.find({ query: {}, sort: "-createdAt" });

      expect(repository.find).toHaveBeenCalledWith(
        expect.objectContaining({ orderByFields: [{ field: "createdAt", direction: "desc" }] }),
      );
    });
  });

  describe("findById", () => {
    it("should return a single cluster entity", async () => {
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.findById({ id: TEST_IDS.clusterId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.clusterId });
      expect(jsonApiService.buildSingle).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("should throw NotFoundException when entity not found", async () => {
      repository.findById.mockResolvedValue(null);
      jsonApiService.buildSingle.mockImplementation(() => {
        throw new NotFoundException();
      });

      await expect(service.findById({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
    });
  });

  describe("create", () => {
    it("should create a new cluster entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.create({
        id: TEST_IDS.clusterId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.clusterId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.createFromDTO({
        data: {
          id: TEST_IDS.clusterId,
          type: "clusters",
          attributes: {},
          relationships: { parent: { data: { id: TEST_IDS.parentId, type: "clusters" } } },
        },
      });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing cluster entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.put({
        id: TEST_IDS.clusterId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.clusterId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.putFromDTO({
        data: {
          id: TEST_IDS.clusterId,
          type: "clusters",
          attributes: {},
        },
      });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing cluster entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patch({
        id: TEST_IDS.clusterId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.clusterId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.clusterId,
          type: "clusters",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing cluster entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_CLUSTER,
        company: { id: TEST_IDS.companyId } as Company,
      });
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.clusterId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.clusterId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.clusterId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_CLUSTER,
        company: { id: "different-company-id" } as Company,
      });

      await expect(service.delete({ id: TEST_IDS.clusterId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - parent", () => {
    it("should find cluster entities by parent ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_CLUSTER]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.parent,
          id: TEST_IDS.parentId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no cluster entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - member", () => {
    it("should find cluster entities by member ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_CLUSTER]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.member,
          id: TEST_IDS.memberId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no cluster entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.member,
        id: TEST_IDS.memberId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - manager", () => {
    it("should find cluster entities by manager ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_CLUSTER]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.manager,
          id: TEST_IDS.managerId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no cluster entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.manager,
        id: TEST_IDS.managerId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - requester", () => {
    it("should find cluster entities by requester ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_CLUSTER]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.requester,
          id: TEST_IDS.requesterId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no cluster entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: ClusterDescriptor.relationshipKeys.requester,
        id: TEST_IDS.requesterId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("addToRelationshipFromDTO - member", () => {
    it("should add member items to cluster", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.member,
        data: [{ id: TEST_IDS.memberId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          relationship: ClusterDescriptor.relationshipKeys.member,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addToRelationshipFromDTO - manager", () => {
    it("should add manager items to cluster", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.manager,
        data: [{ id: TEST_IDS.managerId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          relationship: ClusterDescriptor.relationshipKeys.manager,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addToRelationshipFromDTO - requester", () => {
    it("should add requester items to cluster", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.requester,
        data: [{ id: TEST_IDS.requesterId, type: "user" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          relationship: ClusterDescriptor.relationshipKeys.requester,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - member", () => {
    it("should remove member items from cluster", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.member,
        data: [{ id: TEST_IDS.memberId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          relationship: ClusterDescriptor.relationshipKeys.member,
          itemIds: [TEST_IDS.memberId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - manager", () => {
    it("should remove manager items from cluster", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.manager,
        data: [{ id: TEST_IDS.managerId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          relationship: ClusterDescriptor.relationshipKeys.manager,
          itemIds: [TEST_IDS.managerId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - requester", () => {
    it("should remove requester items from cluster", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.clusterId,
        relationship: ClusterDescriptor.relationshipKeys.requester,
        data: [{ id: TEST_IDS.requesterId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.clusterId,
          relationship: ClusterDescriptor.relationshipKeys.requester,
          itemIds: [TEST_IDS.requesterId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });
  // ---------------------------------------------------------------------------
  // Cluster invariants and the C4 access-control methods (Task 1).
  // ---------------------------------------------------------------------------

  const OTHER_USER_ID = "user0000-0002-4000-a000-0000000000002";

  describe("find", () => {
    it("should guarantee the Global cluster before listing", async () => {
      repository.find.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      await service.find({ query: {} });

      expect(repository.ensureGlobal).toHaveBeenCalled();
    });
  });

  describe("findDirectory", () => {
    it("should list every cluster of the company through the directory query", async () => {
      repository.findDirectory.mockResolvedValue([MOCK_CLUSTER] as unknown as Cluster[]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findDirectory({ query: {} });

      expect(repository.ensureGlobal).toHaveBeenCalled();
      expect(repository.findDirectory).toHaveBeenCalledWith(expect.objectContaining({ cursor: expect.anything() }));
      expect(jsonApiService.buildList).toHaveBeenCalledWith(ClusterDescriptor.model, [MOCK_CLUSTER], expect.anything());
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("createFromDTO - invariants", () => {
    it("should reject a cluster with no parent", async () => {
      await expect(
        service.createFromDTO({ data: { id: TEST_IDS.clusterId, type: "clusters", attributes: {} } }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("should reject a parent the caller does not manage", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.createFromDTO({
          data: {
            id: TEST_IDS.clusterId,
            type: "clusters",
            attributes: {},
            relationships: { parent: { data: { id: TEST_IDS.parentId, type: "clusters" } } },
          },
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("should add the creator as a manager of the new cluster", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO({
        data: {
          id: TEST_IDS.clusterId,
          type: "clusters",
          attributes: {},
          relationships: { parent: { data: [{ id: TEST_IDS.parentId, type: "clusters" }] } },
        },
      });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.userId,
        edge: "MANAGES",
      });
    });
  });

  describe("putFromDTO - invariants", () => {
    it("should refuse to move the Global cluster", async () => {
      repository.isGlobal.mockResolvedValue(true);

      await expect(
        service.putFromDTO({
          data: {
            id: TEST_IDS.clusterId,
            type: "clusters",
            attributes: {},
            relationships: { parent: { data: { id: "cluster0-0002-4000-a000-0000000000002", type: "clusters" } } },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("should refuse a parent that would create a cycle", async () => {
      repository.wouldCycle.mockResolvedValue(true);

      await expect(
        service.putFromDTO({
          data: {
            id: TEST_IDS.clusterId,
            type: "clusters",
            attributes: {},
            relationships: { parent: { data: { id: TEST_IDS.parentId, type: "clusters" } } },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("should refuse a cluster the caller does not manage", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.putFromDTO({ data: { id: TEST_IDS.clusterId, type: "clusters", attributes: {} } }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("putFromDTO - moving under another parent", () => {
    const NEW_PARENT = "cluster0-0003-4000-a000-0000000000003";
    const moveDto = () => ({
      data: {
        id: TEST_IDS.clusterId,
        type: "clusters",
        attributes: {},
        relationships: { parent: { data: { id: NEW_PARENT, type: "clusters" } } },
      },
    });

    it("refuses a manager of the cluster who does not manage the new parent", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_CLUSTER, parent: { id: TEST_IDS.parentId } } as any);
      repository.userCan.mockImplementation(async ({ id }) => id !== NEW_PARENT);

      await expect(service.putFromDTO(moveDto())).rejects.toThrow(ForbiddenException);

      expect(repository.userCan).toHaveBeenCalledWith(expect.objectContaining({ id: NEW_PARENT }));
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("does not re-check an unchanged parent", async () => {
      repository.findById.mockResolvedValue({ ...MOCK_CLUSTER, parent: { id: NEW_PARENT } } as any);
      repository.put.mockResolvedValue(undefined);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.putFromDTO(moveDto());

      expect(repository.userCan).not.toHaveBeenCalledWith(expect.objectContaining({ id: NEW_PARENT }));
      expect(repository.put).toHaveBeenCalled();
    });
  });

  describe("delete - invariants", () => {
    it("should refuse to delete the Global cluster", async () => {
      repository.isGlobal.mockResolvedValue(true);

      await expect(service.delete({ id: TEST_IDS.clusterId })).rejects.toThrow(BadRequestException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should refuse to delete a cluster the caller does not manage", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.delete({ id: TEST_IDS.clusterId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("requestAccess", () => {
    it("should record a REQUESTED_ACCESS_TO edge for the current user", async () => {
      await service.requestAccess({ id: TEST_IDS.clusterId });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.userId,
        edge: "REQUESTED_ACCESS_TO",
      });
    });
  });

  describe("approveAccess", () => {
    it("should add PART_OF and then drop REQUESTED_ACCESS_TO", async () => {
      await service.approveAccess({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID });

      expect(repository.userCan).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        predicate: AccessCypher.clusterManaged,
      });
      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: OTHER_USER_ID,
        edge: "PART_OF",
      });
      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: OTHER_USER_ID,
        edge: "REQUESTED_ACCESS_TO",
      });
      expect(repository.setUserEdge.mock.invocationCallOrder[0]).toBeLessThan(
        repository.deleteUserEdge.mock.invocationCallOrder[0],
      );
    });

    it("should refuse a caller who does not manage the cluster", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.approveAccess({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.setUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("rejectAccess", () => {
    it("should let a requester withdraw their own request without a manager check", async () => {
      repository.userCan.mockResolvedValue(false);

      await service.rejectAccess({ id: TEST_IDS.clusterId, userId: TEST_IDS.userId });

      expect(repository.userCan).not.toHaveBeenCalled();
      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.userId,
        edge: "REQUESTED_ACCESS_TO",
      });
    });

    it("should require management to reject somebody else's request", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.rejectAccess({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.deleteUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("removeMember", () => {
    it("should drop the PART_OF edge", async () => {
      await service.removeMember({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID });

      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: OTHER_USER_ID,
        edge: "PART_OF",
      });
    });

    it("should refuse a caller who does not manage the cluster", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.removeMember({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.deleteUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("addManager", () => {
    it("should write the MANAGES edge", async () => {
      await service.addManager({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID });

      expect(repository.setUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: OTHER_USER_ID,
        edge: "MANAGES",
      });
    });

    it("should refuse a caller who does not manage the cluster", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.addManager({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.setUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("removeManager", () => {
    it("should drop the MANAGES edge", async () => {
      await service.removeManager({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID });

      expect(repository.deleteUserEdge).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: OTHER_USER_ID,
        edge: "MANAGES",
      });
    });

    it("should refuse a caller who does not manage the cluster", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(service.removeManager({ id: TEST_IDS.clusterId, userId: OTHER_USER_ID })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.deleteUserEdge).not.toHaveBeenCalled();
    });
  });

  describe("patchFromDTO", () => {
    let patchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      patchSpy = vi.spyOn(AbstractService.prototype, "patchFromDTO").mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      repository.findById.mockResolvedValue(MOCK_CLUSTER);
    });

    afterEach(() => vi.restoreAllMocks());

    it("refuses a PATCH by a user the PUT check refuses", async () => {
      repository.userCan.mockResolvedValue(false);

      await expect(
        service.patchFromDTO({ data: { id: TEST_IDS.clusterId, type: "clusters", attributes: { name: "x" } } }),
      ).rejects.toThrow(ForbiddenException);
      expect(patchSpy).not.toHaveBeenCalled();
    });

    it("refuses moving the Global cluster", async () => {
      repository.isGlobal.mockResolvedValue(true);

      await expect(
        service.patchFromDTO({
          data: {
            id: TEST_IDS.clusterId,
            type: "clusters",
            attributes: {},
            relationships: { parent: { data: { id: "cluster0-0002-4000-a000-0000000000002", type: "clusters" } } },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });
});
