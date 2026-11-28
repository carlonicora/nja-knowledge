import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import {
  buildCommunityOfExpertiseController,
  type CommunityOfExpertiseControllerHandlers,
} from "./community-of-expertise.controller";

import { CommunityOfExpertiseService } from "../services/community-of-expertise.service";
import { CommunityOfExpertiseDescriptor } from "../entities/community-of-expertise";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";
import { RoleInCommunity } from "../../../../shared";

const CommunityOfExpertiseController = buildCommunityOfExpertiseController();

describe("CommunityOfExpertiseController", () => {
  let controller: CommunityOfExpertiseControllerHandlers;
  let communityOfExpertiseService: Mocked<CommunityOfExpertiseService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    parentId: "communit-0001-4000-a000-0000000000001",
    memberId: "user0000-0001-4000-a000-0000000000001",
    managerId: "user0000-0001-4000-a000-0000000000001",
    requesterId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_COMMUNITYOFEXPERTISE = {
    id: TEST_IDS.communityOfExpertiseId,
    name: "test-name",
    description: "test-description",
    status: "test-status",
    image: "test-image",
    translation: "test-translation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "communities-of-expertise",
      id: TEST_IDS.communityOfExpertiseId,
      attributes: MOCK_COMMUNITYOFEXPERTISE,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "communities-of-expertise",
        id: TEST_IDS.communityOfExpertiseId,
        attributes: MOCK_COMMUNITYOFEXPERTISE,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "communities-of-expertise",
      attributes: {
        name: "test-name",
        status: "test-status",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "communities-of-expertise",
      id: TEST_IDS.communityOfExpertiseId,
      attributes: {
        name: "test-name",
        description: "test-description",
        status: "test-status",
        image: "test-image",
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
    const mockCommunityOfExpertiseService = {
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
      // Task 2 - the C4 routes that replaced the generated relationship endpoints
      findDirectory: vi.fn(),
      requestAccess: vi.fn(),
      rejectAccess: vi.fn(),
      approveAccess: vi.fn(),
      removeMember: vi.fn(),
      updateMemberRole: vi.fn(),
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
      controllers: [CommunityOfExpertiseController],
      providers: [
        {
          provide: CommunityOfExpertiseService,
          useValue: mockCommunityOfExpertiseService,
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

    controller = module.get(CommunityOfExpertiseController);
    communityOfExpertiseService = module.get<CommunityOfExpertiseService>(
      CommunityOfExpertiseService,
    ) as Mocked<CommunityOfExpertiseService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of communityOfExpertise entities", async () => {
      communityOfExpertiseService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(communityOfExpertiseService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      communityOfExpertiseService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(communityOfExpertiseService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      communityOfExpertiseService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(communityOfExpertiseService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single communityOfExpertise entity", async () => {
      communityOfExpertiseService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.communityOfExpertiseId);

      expect(communityOfExpertiseService.findById).toHaveBeenCalledWith({ id: TEST_IDS.communityOfExpertiseId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new communityOfExpertise entity", async () => {
      communityOfExpertiseService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(communityOfExpertiseService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("communities-of-expertise");
    });
  });

  describe("update", () => {
    it("should update an existing communityOfExpertise entity", async () => {
      communityOfExpertiseService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(communityOfExpertiseService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith(
        "communities-of-expertise",
        TEST_IDS.communityOfExpertiseId,
      );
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
        params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(communityOfExpertiseService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing communityOfExpertise entity", async () => {
      communityOfExpertiseService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.communityOfExpertiseId);

      expect(communityOfExpertiseService.delete).toHaveBeenCalledWith({ id: TEST_IDS.communityOfExpertiseId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith(
        "communities-of-expertise",
        TEST_IDS.communityOfExpertiseId,
      );
    });
  });

  describe("findByCluster", () => {
    it("should find communityOfExpertise entities by cluster", async () => {
      communityOfExpertiseService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByCluster(mockReply, TEST_IDS.clusterId, {}, undefined, undefined, undefined);

      expect(communityOfExpertiseService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.cluster,
          id: TEST_IDS.clusterId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByParent", () => {
    it("should find communityOfExpertise entities by parent", async () => {
      communityOfExpertiseService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByParent(mockReply, TEST_IDS.parentId, {}, undefined, undefined, undefined);

      expect(communityOfExpertiseService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.parent,
          id: TEST_IDS.parentId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByMember", () => {
    it("should find communityOfExpertise entities by member", async () => {
      communityOfExpertiseService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByMember(mockReply, TEST_IDS.memberId, {}, undefined, undefined, undefined);

      expect(communityOfExpertiseService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: CommunityOfExpertiseDescriptor.relationshipKeys.member,
          id: TEST_IDS.memberId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  // ---------------------------------------------------------------------------
  // Task 2 - the C4 routes. The generated batch/single relationship endpoints
  // all collided on `communities-of-expertise/:id/users[/:userId]` (only the
  // first survived Nest registration) and were replaced by these.
  // ---------------------------------------------------------------------------

  describe("findDirectory", () => {
    it("returns the unfiltered directory", async () => {
      communityOfExpertiseService.findDirectory.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE as any);

      await controller.findDirectory(mockReply, {});

      expect(communityOfExpertiseService.findDirectory).toHaveBeenCalledWith({ query: {} });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("requestAccess", () => {
    it("delegates to the service and answers 204", async () => {
      communityOfExpertiseService.requestAccess.mockResolvedValue(undefined);

      await controller.requestAccess(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
      );

      expect(communityOfExpertiseService.requestAccess).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("rejectAccess", () => {
    it("delegates to the service and answers 204", async () => {
      communityOfExpertiseService.rejectAccess.mockResolvedValue(undefined);

      await controller.rejectAccess(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        TEST_IDS.requesterId,
      );

      expect(communityOfExpertiseService.rejectAccess).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.requesterId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("approveAccess", () => {
    it("delegates to the service and answers 204", async () => {
      communityOfExpertiseService.approveAccess.mockResolvedValue(undefined);

      await controller.approveAccess(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        TEST_IDS.memberId,
      );

      expect(communityOfExpertiseService.approveAccess).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("removeMember", () => {
    it("delegates to the service and answers 204", async () => {
      communityOfExpertiseService.removeMember.mockResolvedValue(undefined);

      await controller.removeMember(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        TEST_IDS.memberId,
      );

      expect(communityOfExpertiseService.removeMember).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("updateMemberRole", () => {
    it("reads the role from the body and answers 204", async () => {
      communityOfExpertiseService.updateMemberRole.mockResolvedValue(undefined);

      await controller.updateMemberRole(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        TEST_IDS.memberId,
        {
          data: { attributes: { role: RoleInCommunity.expert } },
        } as any,
      );

      expect(communityOfExpertiseService.updateMemberRole).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.memberId,
        role: RoleInCommunity.expert,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("addManager", () => {
    it("delegates to the service and answers 204", async () => {
      communityOfExpertiseService.addManager.mockResolvedValue(undefined);

      await controller.addManager(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        TEST_IDS.managerId,
      );

      expect(communityOfExpertiseService.addManager).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.managerId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("removeManager", () => {
    it("delegates to the service and answers 204", async () => {
      communityOfExpertiseService.removeManager.mockResolvedValue(undefined);

      await controller.removeManager(
        { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any,
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        TEST_IDS.managerId,
      );

      expect(communityOfExpertiseService.removeManager).toHaveBeenCalledWith({
        id: TEST_IDS.communityOfExpertiseId,
        userId: TEST_IDS.managerId,
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });
});
