import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildDiscussionReplyController, type DiscussionReplyControllerHandlers } from "./discussion-reply.controller";
import { DiscussionReplyService } from "../services/discussion-reply.service";
import { DiscussionReplyDescriptor } from "../entities/discussion-reply";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const DiscussionReplyController = buildDiscussionReplyController();

describe("DiscussionReplyController", () => {
  let controller: DiscussionReplyControllerHandlers;
  let discussionReplyService: Mocked<DiscussionReplyService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    discussionReplyId: "discussi-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    discussionId: "discussi-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_DISCUSSIONREPLY = {
    id: TEST_IDS.discussionReplyId,
    content: "test-content",
    translation: "test-translation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "discussion-replies",
      id: TEST_IDS.discussionReplyId,
      attributes: MOCK_DISCUSSIONREPLY,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "discussion-replies",
        id: TEST_IDS.discussionReplyId,
        attributes: MOCK_DISCUSSIONREPLY,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "discussion-replies",
      attributes: {
        content: "test-content",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "discussion-replies",
      id: TEST_IDS.discussionReplyId,
      attributes: {
        content: "test-content",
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
    const mockDiscussionReplyService = {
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
    };

    const mockCacheService = {
      invalidateByType: vi.fn(),
      invalidateByElement: vi.fn(),
    };

    const mockAuditService = {
      logRead: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DiscussionReplyController],
      providers: [
        {
          provide: DiscussionReplyService,
          useValue: mockDiscussionReplyService,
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

    controller = module.get(DiscussionReplyController);
    discussionReplyService = module.get<DiscussionReplyService>(
      DiscussionReplyService,
    ) as Mocked<DiscussionReplyService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of discussionReply entities", async () => {
      discussionReplyService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(discussionReplyService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      discussionReplyService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(discussionReplyService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      discussionReplyService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(discussionReplyService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single discussionReply entity", async () => {
      discussionReplyService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { discussionReplyId: TEST_IDS.discussionReplyId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.discussionReplyId);

      expect(discussionReplyService.findById).toHaveBeenCalledWith({ id: TEST_IDS.discussionReplyId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new discussionReply entity", async () => {
      discussionReplyService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(discussionReplyService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("discussion-replies");
    });
  });

  describe("update", () => {
    it("should update an existing discussionReply entity", async () => {
      discussionReplyService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { discussionReplyId: TEST_IDS.discussionReplyId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(discussionReplyService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("discussion-replies", TEST_IDS.discussionReplyId);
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
        params: { discussionReplyId: TEST_IDS.discussionReplyId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(discussionReplyService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing discussionReply entity", async () => {
      discussionReplyService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { discussionReplyId: TEST_IDS.discussionReplyId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.discussionReplyId);

      expect(discussionReplyService.delete).toHaveBeenCalledWith({ id: TEST_IDS.discussionReplyId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("discussion-replies", TEST_IDS.discussionReplyId);
    });
  });

  describe("findByDiscussion", () => {
    it("should find discussionReply entities by discussion", async () => {
      discussionReplyService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByDiscussion(mockReply, TEST_IDS.discussionId, {}, undefined, undefined, undefined);

      expect(discussionReplyService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DiscussionReplyDescriptor.relationshipKeys.discussion,
          id: TEST_IDS.discussionId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });
});
