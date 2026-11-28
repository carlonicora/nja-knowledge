import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildArticleController, type ArticleControllerHandlers } from "./article.controller";
import { ArticleService } from "../services/article.service";
import { ArticleDescriptor } from "../entities/article";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const ArticleController = buildArticleController();

describe("ArticleController", () => {
  let controller: ArticleControllerHandlers;
  let articleService: Mocked<ArticleService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    articleId: "article0-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
    editorId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_ARTICLE = {
    id: TEST_IDS.articleId,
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
      type: "articles",
      id: TEST_IDS.articleId,
      attributes: MOCK_ARTICLE,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "articles",
        id: TEST_IDS.articleId,
        attributes: MOCK_ARTICLE,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "articles",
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
      type: "articles",
      id: TEST_IDS.articleId,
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
    const mockArticleService = {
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
    };

    const mockCacheService = {
      invalidateByType: vi.fn(),
      invalidateByElement: vi.fn(),
    };

    const mockAuditService = {
      logRead: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ArticleController],
      providers: [
        {
          provide: ArticleService,
          useValue: mockArticleService,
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

    controller = module.get(ArticleController);
    articleService = module.get<ArticleService>(ArticleService) as Mocked<ArticleService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of article entities", async () => {
      articleService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(articleService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      articleService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(articleService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      articleService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(articleService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single article entity", async () => {
      articleService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { articleId: TEST_IDS.articleId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.articleId);

      expect(articleService.findById).toHaveBeenCalledWith({ id: TEST_IDS.articleId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new article entity", async () => {
      articleService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(articleService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("articles");
    });
  });

  describe("update", () => {
    it("should update an existing article entity", async () => {
      articleService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { articleId: TEST_IDS.articleId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(articleService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("articles", TEST_IDS.articleId);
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
        params: { articleId: TEST_IDS.articleId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(articleService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing article entity", async () => {
      articleService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { articleId: TEST_IDS.articleId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.articleId);

      expect(articleService.delete).toHaveBeenCalledWith({ id: TEST_IDS.articleId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("articles", TEST_IDS.articleId);
    });
  });

  describe("findByCommunityOfExpertise", () => {
    it("should find article entities by communityOfExpertise", async () => {
      articleService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByCommunityOfExpertise(
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        {},
        undefined,
        undefined,
        undefined,
      );

      expect(articleService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ArticleDescriptor.relationshipKeys.communityOfExpertise,
          id: TEST_IDS.communityOfExpertiseId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByTaxonomy", () => {
    it("should find article entities by taxonomy", async () => {
      articleService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByTaxonomy(mockReply, TEST_IDS.taxonomyId, {}, undefined, undefined, undefined);

      expect(articleService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ArticleDescriptor.relationshipKeys.taxonomy,
          id: TEST_IDS.taxonomyId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByEditor", () => {
    it("should find article entities by editor", async () => {
      articleService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByEditor(mockReply, TEST_IDS.editorId, {}, undefined, undefined, undefined);

      expect(articleService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ArticleDescriptor.relationshipKeys.editor,
          id: TEST_IDS.editorId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("addTaxonomies", () => {
    it("should add taxonomy items to article", async () => {
      articleService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomies(mockReply, TEST_IDS.articleId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(articleService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.articleId,
          relationship: ArticleDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomies", () => {
    it("should remove taxonomy items from article", async () => {
      articleService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomies(mockReply, TEST_IDS.articleId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(articleService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.articleId,
          relationship: ArticleDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addTaxonomy (single)", () => {
    it("should add single taxonomy to article", async () => {
      articleService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomy(mockReply, TEST_IDS.articleId, TEST_IDS.taxonomyId, { data: {} });

      expect(articleService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomy (single)", () => {
    it("should remove single taxonomy from article", async () => {
      articleService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomy(mockReply, TEST_IDS.articleId, TEST_IDS.taxonomyId);

      expect(articleService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe("addEditors", () => {
    it("should add editor items to article", async () => {
      articleService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addEditors(mockReply, TEST_IDS.articleId, {
        data: [{ id: TEST_IDS.editorId, type: "user" }],
      });

      expect(articleService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.articleId,
          relationship: ArticleDescriptor.relationshipKeys.editor,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeEditors", () => {
    it("should remove editor items from article", async () => {
      articleService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeEditors(mockReply, TEST_IDS.articleId, {
        data: [{ id: TEST_IDS.editorId, type: "user" }],
      });

      expect(articleService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.articleId,
          relationship: ArticleDescriptor.relationshipKeys.editor,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addEditor (single)", () => {
    it("should add single editor to article", async () => {
      articleService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addEditor(mockReply, TEST_IDS.articleId, TEST_IDS.editorId, { data: {} });

      expect(articleService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeEditor (single)", () => {
    it("should remove single editor from article", async () => {
      articleService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeEditor(mockReply, TEST_IDS.articleId, TEST_IDS.editorId);

      expect(articleService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe("C4 custom routes", () => {
    it("findByAuthor delegates to findByRelated with the author key", async () => {
      articleService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByAuthor(mockReply, TEST_IDS.userId, {}, undefined, undefined, undefined);

      expect(articleService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ArticleDescriptor.relationshipKeys.author,
          id: TEST_IDS.userId,
        }),
      );
    });

    it("propose delegates to the service and sends the JSON:API response", async () => {
      articleService.propose.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.propose({ params: { articleId: TEST_IDS.articleId } } as any, mockReply, TEST_IDS.articleId);

      expect(articleService.propose).toHaveBeenCalledWith({ id: TEST_IDS.articleId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });

    it("approve delegates to the service", async () => {
      articleService.approve.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.approve({ params: { articleId: TEST_IDS.articleId } } as any, mockReply, TEST_IDS.articleId);

      expect(articleService.approve).toHaveBeenCalledWith({ id: TEST_IDS.articleId });
    });

    it("reject delegates to the service", async () => {
      articleService.reject.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.reject({ params: { articleId: TEST_IDS.articleId } } as any, mockReply, TEST_IDS.articleId);

      expect(articleService.reject).toHaveBeenCalledWith({ id: TEST_IDS.articleId });
    });

    it("patchTranslations unwraps the TranslationPatchDTO", async () => {
      articleService.patchTranslations.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.patchTranslations(
        { params: { articleId: TEST_IDS.articleId } } as any,
        mockReply,
        TEST_IDS.articleId,
        {
          data: { attributes: { language: "it", fields: { name: "Ciao" } } },
        } as any,
      );

      expect(articleService.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.articleId,
        language: "it",
        fields: { name: "Ciao" },
      });
    });
  });

  describe("users/:userId/edited-articles", () => {
    it("delegates to findByRelated with the editor key", async () => {
      articleService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByEditor(mockReply, TEST_IDS.userId, {}, undefined, undefined, undefined);

      expect(articleService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: ArticleDescriptor.relationshipKeys.editor,
          id: TEST_IDS.userId,
        }),
      );
    });
  });
});
