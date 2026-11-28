import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildDocumentController, type DocumentControllerHandlers } from "./document.controller";
import { DocumentService } from "../services/document.service";
import { DocumentDescriptor } from "../entities/document";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const DocumentController = buildDocumentController();

describe("DocumentController", () => {
  let controller: DocumentControllerHandlers;
  let documentService: Mocked<DocumentService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    documentId: "document-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
    editorId: "user0000-0001-4000-a000-0000000000001",
  };

  const MOCK_DOCUMENT = {
    id: TEST_IDS.documentId,
    name: "test-name",
    url: "test-url",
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
      type: "documents",
      id: TEST_IDS.documentId,
      attributes: MOCK_DOCUMENT,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "documents",
        id: TEST_IDS.documentId,
        attributes: MOCK_DOCUMENT,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "documents",
      attributes: {
        name: "test-name",
        url: "test-url",
        language: "test-language",
        status: "test-status",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "documents",
      id: TEST_IDS.documentId,
      attributes: {
        name: "test-name",
        url: "test-url",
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
    const mockDocumentService = {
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
      controllers: [DocumentController],
      providers: [
        {
          provide: DocumentService,
          useValue: mockDocumentService,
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

    controller = module.get(DocumentController);
    documentService = module.get<DocumentService>(DocumentService) as Mocked<DocumentService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of document entities", async () => {
      documentService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(documentService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      documentService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(documentService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      documentService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(documentService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single document entity", async () => {
      documentService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { documentId: TEST_IDS.documentId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.documentId);

      expect(documentService.findById).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new document entity", async () => {
      documentService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(documentService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("documents");
    });
  });

  describe("update", () => {
    it("should update an existing document entity", async () => {
      documentService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { documentId: TEST_IDS.documentId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(documentService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("documents", TEST_IDS.documentId);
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
        params: { documentId: TEST_IDS.documentId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(documentService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing document entity", async () => {
      documentService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { documentId: TEST_IDS.documentId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.documentId);

      expect(documentService.delete).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("documents", TEST_IDS.documentId);
    });
  });

  describe("findByCommunityOfExpertise", () => {
    it("should find document entities by communityOfExpertise", async () => {
      documentService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByCommunityOfExpertise(
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        {},
        undefined,
        undefined,
        undefined,
      );

      expect(documentService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.communityOfExpertise,
          id: TEST_IDS.communityOfExpertiseId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByTaxonomy", () => {
    it("should find document entities by taxonomy", async () => {
      documentService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByTaxonomy(mockReply, TEST_IDS.taxonomyId, {}, undefined, undefined, undefined);

      expect(documentService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
          id: TEST_IDS.taxonomyId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByEditor", () => {
    it("should find document entities by editor", async () => {
      documentService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByEditor(mockReply, TEST_IDS.editorId, {}, undefined, undefined, undefined);

      expect(documentService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.editor,
          id: TEST_IDS.editorId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("addTaxonomies", () => {
    it("should add taxonomy items to document", async () => {
      documentService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomies(mockReply, TEST_IDS.documentId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(documentService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomies", () => {
    it("should remove taxonomy items from document", async () => {
      documentService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomies(mockReply, TEST_IDS.documentId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(documentService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addTaxonomy (single)", () => {
    it("should add single taxonomy to document", async () => {
      documentService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomy(mockReply, TEST_IDS.documentId, TEST_IDS.taxonomyId, { data: {} });

      expect(documentService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomy (single)", () => {
    it("should remove single taxonomy from document", async () => {
      documentService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomy(mockReply, TEST_IDS.documentId, TEST_IDS.taxonomyId);

      expect(documentService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe("addEditors", () => {
    it("should add editor items to document", async () => {
      documentService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addEditors(mockReply, TEST_IDS.documentId, {
        data: [{ id: TEST_IDS.editorId, type: "user" }],
      });

      expect(documentService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.editor,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeEditors", () => {
    it("should remove editor items from document", async () => {
      documentService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeEditors(mockReply, TEST_IDS.documentId, {
        data: [{ id: TEST_IDS.editorId, type: "user" }],
      });

      expect(documentService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.documentId,
          relationship: DocumentDescriptor.relationshipKeys.editor,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addEditor (single)", () => {
    it("should add single editor to document", async () => {
      documentService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addEditor(mockReply, TEST_IDS.documentId, TEST_IDS.editorId, { data: {} });

      expect(documentService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeEditor (single)", () => {
    it("should remove single editor from document", async () => {
      documentService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeEditor(mockReply, TEST_IDS.documentId, TEST_IDS.editorId);

      expect(documentService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe("C4 custom routes", () => {
    it("findByAuthor delegates to findByRelated with the author key", async () => {
      documentService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByAuthor(mockReply, TEST_IDS.userId, {}, undefined, undefined, undefined);

      expect(documentService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.author,
          id: TEST_IDS.userId,
        }),
      );
    });

    it("propose delegates to the service and sends the JSON:API response", async () => {
      documentService.propose.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.propose({ params: { documentId: TEST_IDS.documentId } } as any, mockReply, TEST_IDS.documentId);

      expect(documentService.propose).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });

    it("approve delegates to the service", async () => {
      documentService.approve.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.approve({ params: { documentId: TEST_IDS.documentId } } as any, mockReply, TEST_IDS.documentId);

      expect(documentService.approve).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
    });

    it("reject delegates to the service", async () => {
      documentService.reject.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.reject({ params: { documentId: TEST_IDS.documentId } } as any, mockReply, TEST_IDS.documentId);

      expect(documentService.reject).toHaveBeenCalledWith({ id: TEST_IDS.documentId });
    });

    it("patchTranslations unwraps the TranslationPatchDTO", async () => {
      documentService.patchTranslations.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.patchTranslations(
        { params: { documentId: TEST_IDS.documentId } } as any,
        mockReply,
        TEST_IDS.documentId,
        {
          data: { attributes: { language: "it", fields: { name: "Ciao" } } },
        } as any,
      );

      expect(documentService.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.documentId,
        language: "it",
        fields: { name: "Ciao" },
      });
    });
  });

  describe("users/:userId/edited-documents", () => {
    it("delegates to findByRelated with the editor key", async () => {
      documentService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByEditor(mockReply, TEST_IDS.userId, {}, undefined, undefined, undefined);

      expect(documentService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: DocumentDescriptor.relationshipKeys.editor,
          id: TEST_IDS.userId,
        }),
      );
    });
  });
});
