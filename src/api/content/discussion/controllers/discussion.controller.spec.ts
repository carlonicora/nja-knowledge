import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildDiscussionController, type DiscussionControllerHandlers } from "./discussion.controller";
import { DiscussionService } from "../services/discussion.service";
import { DiscussionDescriptor } from "../entities/discussion";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const DiscussionController = buildDiscussionController();

describe("DiscussionController", () => {
  let controller: DiscussionControllerHandlers;
  let discussionService: Mocked<DiscussionService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    discussionId: "discussi-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
    articleId: "article0-0001-4000-a000-0000000000001",
  };

  const MOCK_DISCUSSION = {
    id: TEST_IDS.discussionId,
    name: "test-name",
    content: "test-content",
    abstract: "test-abstract",
    tldr: "test-tldr",
    aiStatus: "test-aiStatus",
    language: "test-language",
    status: "test-status",
    translation: "test-translation",
    abstractTranslation: "test-abstractTranslation",
    tldrTranslation: "test-tldrTranslation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "discussions",
      id: TEST_IDS.discussionId,
      attributes: MOCK_DISCUSSION,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "discussions",
        id: TEST_IDS.discussionId,
        attributes: MOCK_DISCUSSION,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "discussions",
      attributes: {
        name: "test-name",
        content: "test-content",
        language: "test-language",
        status: "test-status",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "discussions",
      id: TEST_IDS.discussionId,
      attributes: {
        name: "test-name",
        content: "test-content",
        abstract: "test-abstract",
        tldr: "test-tldr",
        aiStatus: "test-aiStatus",
        language: "test-language",
        status: "test-status",
        translation: "test-translation",
        abstractTranslation: "test-abstractTranslation",
        tldrTranslation: "test-tldrTranslation",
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
    const mockDiscussionService = {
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
      propose: vi.fn(),
      approve: vi.fn(),
      reject: vi.fn(),
      patchTranslations: vi.fn(),
      approveReply: vi.fn(),
      generateArticle: vi.fn(),
    };

    const mockCacheService = {
      invalidateByType: vi.fn(),
      invalidateByElement: vi.fn(),
    };

    const mockAuditService = {
      logRead: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DiscussionController],
      providers: [
        {
          provide: DiscussionService,
          useValue: mockDiscussionService,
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

    controller = module.get(DiscussionController);
    discussionService = module.get<DiscussionService>(DiscussionService) as Mocked<DiscussionService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of discussion entities", async () => {
      discussionService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(discussionService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      discussionService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(discussionService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      discussionService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(discussionService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single discussion entity", async () => {
      discussionService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { discussionId: TEST_IDS.discussionId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.discussionId);

      expect(discussionService.findById).toHaveBeenCalledWith({ id: TEST_IDS.discussionId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new discussion entity", async () => {
      discussionService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(discussionService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("discussions");
    });
  });

  describe("update", () => {
    it("should update an existing discussion entity", async () => {
      discussionService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { discussionId: TEST_IDS.discussionId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(discussionService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("discussions", TEST_IDS.discussionId);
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
        params: { discussionId: TEST_IDS.discussionId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(discussionService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing discussion entity", async () => {
      discussionService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { discussionId: TEST_IDS.discussionId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.discussionId);

      expect(discussionService.delete).toHaveBeenCalledWith({ id: TEST_IDS.discussionId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("discussions", TEST_IDS.discussionId);
    });
  });

  describe("findByCommunityOfExpertise", () => {
    it("should find discussion entities by communityOfExpertise", async () => {
      discussionService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByCommunityOfExpertise(
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        {},
        undefined,
        undefined,
        undefined,
      );

      expect(discussionService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DiscussionDescriptor.relationshipKeys.communityOfExpertise,
          id: TEST_IDS.communityOfExpertiseId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByTaxonomy", () => {
    it("should find discussion entities by taxonomy", async () => {
      discussionService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByTaxonomy(mockReply, TEST_IDS.taxonomyId, {}, undefined, undefined, undefined);

      expect(discussionService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DiscussionDescriptor.relationshipKeys.taxonomy,
          id: TEST_IDS.taxonomyId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByArticle", () => {
    it("should find discussion entities by article", async () => {
      discussionService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByArticle(mockReply, TEST_IDS.articleId, {}, undefined, undefined, undefined);

      expect(discussionService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DiscussionDescriptor.relationshipKeys.article,
          id: TEST_IDS.articleId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("addTaxonomies", () => {
    it("should add taxonomy items to discussion", async () => {
      discussionService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomies(mockReply, TEST_IDS.discussionId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(discussionService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.discussionId,
          relationship: DiscussionDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomies", () => {
    it("should remove taxonomy items from discussion", async () => {
      discussionService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomies(mockReply, TEST_IDS.discussionId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(discussionService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.discussionId,
          relationship: DiscussionDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addTaxonomy (single)", () => {
    it("should add single taxonomy to discussion", async () => {
      discussionService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomy(mockReply, TEST_IDS.discussionId, TEST_IDS.taxonomyId, { data: {} });

      expect(discussionService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomy (single)", () => {
    it("should remove single taxonomy from discussion", async () => {
      discussionService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomy(mockReply, TEST_IDS.discussionId, TEST_IDS.taxonomyId);

      expect(discussionService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe("C4 custom routes", () => {
    it("findByAuthor delegates to findByRelated with the author key", async () => {
      discussionService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByAuthor(mockReply, TEST_IDS.userId, {}, undefined, undefined, undefined);

      expect(discussionService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DiscussionDescriptor.relationshipKeys.author,
          id: TEST_IDS.userId,
        }),
      );
    });

    it("propose delegates to the service and sends the JSON:API response", async () => {
      discussionService.propose.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.propose(
        { params: { discussionId: TEST_IDS.discussionId } } as any,
        mockReply,
        TEST_IDS.discussionId,
      );

      expect(discussionService.propose).toHaveBeenCalledWith({ id: TEST_IDS.discussionId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });

    it("approve delegates to the service", async () => {
      discussionService.approve.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.approve(
        { params: { discussionId: TEST_IDS.discussionId } } as any,
        mockReply,
        TEST_IDS.discussionId,
      );

      expect(discussionService.approve).toHaveBeenCalledWith({ id: TEST_IDS.discussionId });
    });

    it("reject delegates to the service", async () => {
      discussionService.reject.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.reject(
        { params: { discussionId: TEST_IDS.discussionId } } as any,
        mockReply,
        TEST_IDS.discussionId,
      );

      expect(discussionService.reject).toHaveBeenCalledWith({ id: TEST_IDS.discussionId });
    });

    it("patchTranslations unwraps the TranslationPatchDTO", async () => {
      discussionService.patchTranslations.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.patchTranslations(
        { params: { discussionId: TEST_IDS.discussionId } } as any,
        mockReply,
        TEST_IDS.discussionId,
        {
          data: { attributes: { language: "it", fields: { name: "Ciao" } } },
        } as any,
      );

      expect(discussionService.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.discussionId,
        language: "it",
        fields: { name: "Ciao" },
      });
    });
  });

  describe("discussion-only routes", () => {
    it("approveReply delegates to the service", async () => {
      discussionService.approveReply.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.approveReply(
        { params: { discussionId: TEST_IDS.discussionId } } as any,
        mockReply,
        TEST_IDS.discussionId,
        "reply-0001",
      );

      expect(discussionService.approveReply).toHaveBeenCalledWith({
        id: TEST_IDS.discussionId,
        replyId: "reply-0001",
      });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });

    it("generateArticle delegates to the service and returns the article", async () => {
      discussionService.generateArticle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.generateArticle(
        { params: { discussionId: TEST_IDS.discussionId } } as any,
        mockReply,
        TEST_IDS.discussionId,
      );

      expect(discussionService.generateArticle).toHaveBeenCalledWith({ id: TEST_IDS.discussionId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });
});
