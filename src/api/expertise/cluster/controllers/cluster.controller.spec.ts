import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildClusterController, type ClusterControllerHandlers } from "./cluster.controller";

import { ClusterService } from "../services/cluster.service";
import { ClusterDescriptor } from "../entities/cluster";
import { clusterMeta } from "../entities/cluster.meta";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const ClusterController = buildClusterController();

describe("ClusterController", () => {
  let controller: ClusterControllerHandlers;
  let clusterService: Mocked<ClusterService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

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
    name: "test-name",
    description: "test-description",
    isGlobal: true,
    translation: "test-translation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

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

  const MOCK_POST_DTO = {
    data: {
      type: "clusters",
      attributes: {
        name: "test-name",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "clusters",
      id: TEST_IDS.clusterId,
      attributes: {
        name: "test-name",
        description: "test-description",
        isGlobal: true,
        translation: "test-translation",
      },
    },
  };

  const mockRequest = {
    user: { userId: TEST_IDS.userId, companyId: TEST_IDS.companyId, roles: [] },
  } as AuthenticatedRequest;

  const mockReply = {
    send: vi.fn(),
  } as unknown as FastifyReply;

  beforeEach(async () => {
    const mockClusterService = {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      createFromDTO: vi.fn(),
      put: vi.fn(),
      putFromDTO: vi.fn(),
      patch: vi.fn(),
      patchFromDTO: vi.fn(),
      delete: vi.fn(),
      findByRelated: vi.fn(),
      addToRelationshipFromDTO: vi.fn(),
      removeFromRelationshipFromDTO: vi.fn(),
      // C4 cluster routes
      findDirectory: vi.fn(),
      requestAccess: vi.fn(),
      approveAccess: vi.fn(),
      rejectAccess: vi.fn(),
      removeMember: vi.fn(),
      addManager: vi.fn(),
      removeManager: vi.fn(),
    };

    const mockCacheService = {
      invalidateByType: vi.fn(),
      invalidateByElement: vi.fn(),
    };

    const mockAuditService = {
      logRead: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClusterController],
      providers: [
        {
          provide: ClusterService,
          useValue: mockClusterService,
        },
        {
          provide: CacheService,
          useValue: mockCacheService,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(ClusterController);
    clusterService = module.get<ClusterService>(ClusterService) as Mocked<ClusterService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of cluster entities", async () => {
      clusterService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(clusterService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      clusterService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(clusterService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      clusterService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(clusterService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single cluster entity", async () => {
      clusterService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { clusterId: TEST_IDS.clusterId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.clusterId);

      expect(clusterService.findById).toHaveBeenCalledWith({ id: TEST_IDS.clusterId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new cluster entity", async () => {
      clusterService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(clusterService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("clusters");
    });
  });

  describe("update", () => {
    it("should update an existing cluster entity", async () => {
      clusterService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { clusterId: TEST_IDS.clusterId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(clusterService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("clusters", TEST_IDS.clusterId);
    });

    it("should throw PreconditionFailedException when ID in URL does not match ID in body", async () => {
      const invalidDTO = {
        data: {
          ...MOCK_PUT_DTO.data,
          id: "different-id",
        },
      };
      const requestWithParams = {
        ...mockRequest,
        params: { clusterId: TEST_IDS.clusterId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(clusterService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing cluster entity", async () => {
      clusterService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { clusterId: TEST_IDS.clusterId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.clusterId);

      expect(clusterService.delete).toHaveBeenCalledWith({ id: TEST_IDS.clusterId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("clusters", TEST_IDS.clusterId);
    });
  });

  describe("findByParent", () => {
    it("should find cluster entities by parent", async () => {
      clusterService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByParent(mockReply, TEST_IDS.parentId, {}, undefined, undefined, undefined);

      expect(clusterService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.parent,
          id: TEST_IDS.parentId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByMember", () => {
    it("should find cluster entities by member", async () => {
      clusterService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByMember(mockReply, TEST_IDS.memberId, {}, undefined, undefined, undefined);

      expect(clusterService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.member,
          id: TEST_IDS.memberId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByManager", () => {
    it("should find cluster entities by manager", async () => {
      clusterService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByManager(mockReply, TEST_IDS.managerId, {}, undefined, undefined, undefined);

      expect(clusterService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.manager,
          id: TEST_IDS.managerId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByRequester", () => {
    it("should find cluster entities by requester", async () => {
      clusterService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByRequester(mockReply, TEST_IDS.requesterId, {}, undefined, undefined, undefined);

      expect(clusterService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ClusterDescriptor.relationshipKeys.requester,
          id: TEST_IDS.requesterId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  // ---------------------------------------------------------------------------
  // C4 cluster routes. These replace the generated relationship handlers, which
  // all resolved to the same `clusters/:clusterId/users[/:userId]` path (the
  // route is built from the TARGET meta, so member/manager/requester collided
  // and only the first registration was reachable).
  // ---------------------------------------------------------------------------

  describe("findDirectory", () => {
    it("should return the company-wide cluster directory", async () => {
      clusterService.findDirectory.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findDirectory(mockReply, { page: 1 });

      expect(clusterService.findDirectory).toHaveBeenCalledWith({ query: { page: 1 } });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("requestAccess", () => {
    it("should ask the service to record the current user's request and send no content", async () => {
      clusterService.requestAccess.mockResolvedValue(undefined);

      await controller.requestAccess(
        { params: { clusterId: TEST_IDS.clusterId } } as any,
        mockReply,
        TEST_IDS.clusterId,
      );

      expect(clusterService.requestAccess).toHaveBeenCalledWith({ id: TEST_IDS.clusterId });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("rejectAccess", () => {
    it("should delegate the rejection with cluster and user and send no content", async () => {
      clusterService.rejectAccess.mockResolvedValue(undefined);

      await controller.rejectAccess(
        { params: { clusterId: TEST_IDS.clusterId } } as any,
        mockReply,
        TEST_IDS.clusterId,
        TEST_IDS.requesterId,
      );

      expect(clusterService.rejectAccess).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.requesterId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("approveAccess", () => {
    it("should delegate the approval with cluster and user and send no content", async () => {
      clusterService.approveAccess.mockResolvedValue(undefined);

      await controller.approveAccess(
        { params: { clusterId: TEST_IDS.clusterId } } as any,
        mockReply,
        TEST_IDS.clusterId,
        TEST_IDS.requesterId,
      );

      expect(clusterService.approveAccess).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.requesterId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("removeMember", () => {
    it("should delegate the removal with cluster and user and send no content", async () => {
      clusterService.removeMember.mockResolvedValue(undefined);

      await controller.removeMember(
        { params: { clusterId: TEST_IDS.clusterId } } as any,
        mockReply,
        TEST_IDS.clusterId,
        TEST_IDS.memberId,
      );

      expect(clusterService.removeMember).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.memberId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("addManager", () => {
    it("should delegate the promotion with cluster and user and send no content", async () => {
      clusterService.addManager.mockResolvedValue(undefined);

      await controller.addManager(
        { params: { clusterId: TEST_IDS.clusterId } } as any,
        mockReply,
        TEST_IDS.clusterId,
        TEST_IDS.managerId,
      );

      expect(clusterService.addManager).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.managerId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("removeManager", () => {
    it("should delegate the demotion with cluster and user and send no content", async () => {
      clusterService.removeManager.mockResolvedValue(undefined);

      await controller.removeManager(
        { params: { clusterId: TEST_IDS.clusterId } } as any,
        mockReply,
        TEST_IDS.clusterId,
        TEST_IDS.managerId,
      );

      expect(clusterService.removeManager).toHaveBeenCalledWith({
        id: TEST_IDS.clusterId,
        userId: TEST_IDS.managerId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("route declaration order", () => {
    it("declares clusters/directory before clusters/:clusterId", () => {
      const paths = Object.getOwnPropertyNames(ClusterController.prototype)
        .filter((name) => name !== "constructor")
        .map((name) => Reflect.getMetadata("path", (ClusterController.prototype as any)[name]) as string);

      expect(paths).toContain(`${clusterMeta.endpoint}/directory`);
      expect(paths.indexOf(`${clusterMeta.endpoint}/directory`)).toBeLessThan(
        paths.indexOf(`${clusterMeta.endpoint}/:clusterId`),
      );
    });
  });
});
