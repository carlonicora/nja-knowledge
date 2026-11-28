import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildTaxonomyController, type TaxonomyControllerHandlers } from "./taxonomy.controller";

import { TaxonomyService } from "../services/taxonomy.service";
import { TaxonomyDescriptor } from "../entities/taxonomy";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const TaxonomyController = buildTaxonomyController();

describe("TaxonomyController", () => {
  let controller: TaxonomyControllerHandlers;
  let taxonomyService: Mocked<TaxonomyService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    parentId: "taxonomy-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
  };

  const MOCK_TAXONOMY = {
    id: TEST_IDS.taxonomyId,
    name: "test-name",
    description: "test-description",
    translation: "test-translation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "taxonomies",
      id: TEST_IDS.taxonomyId,
      attributes: MOCK_TAXONOMY,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "taxonomies",
        id: TEST_IDS.taxonomyId,
        attributes: MOCK_TAXONOMY,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "taxonomies",
      attributes: {
        name: "test-name",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "taxonomies",
      id: TEST_IDS.taxonomyId,
      attributes: {
        name: "test-name",
        description: "test-description",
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
    const mockTaxonomyService = {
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
      // Phlow additions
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
      controllers: [TaxonomyController],
      providers: [
        {
          provide: TaxonomyService,
          useValue: mockTaxonomyService,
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

    controller = module.get(TaxonomyController);
    taxonomyService = module.get<TaxonomyService>(TaxonomyService) as Mocked<TaxonomyService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of taxonomy entities", async () => {
      taxonomyService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(taxonomyService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      taxonomyService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(taxonomyService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      taxonomyService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(taxonomyService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single taxonomy entity", async () => {
      taxonomyService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { taxonomyId: TEST_IDS.taxonomyId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.taxonomyId);

      expect(taxonomyService.findById).toHaveBeenCalledWith({ id: TEST_IDS.taxonomyId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new taxonomy entity", async () => {
      taxonomyService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(taxonomyService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("taxonomies");
    });
  });

  describe("update", () => {
    it("should update an existing taxonomy entity", async () => {
      taxonomyService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { taxonomyId: TEST_IDS.taxonomyId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(taxonomyService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("taxonomies", TEST_IDS.taxonomyId);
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
        params: { taxonomyId: TEST_IDS.taxonomyId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(taxonomyService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing taxonomy entity", async () => {
      taxonomyService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { taxonomyId: TEST_IDS.taxonomyId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.taxonomyId);

      expect(taxonomyService.delete).toHaveBeenCalledWith({ id: TEST_IDS.taxonomyId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("taxonomies", TEST_IDS.taxonomyId);
    });
  });

  describe("findByParent", () => {
    it("should find taxonomy entities by parent", async () => {
      taxonomyService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByParent(mockReply, TEST_IDS.parentId, {}, undefined, undefined, undefined);

      expect(taxonomyService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: TaxonomyDescriptor.relationshipKeys.parent,
          id: TEST_IDS.parentId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByCommunityOfExpertise", () => {
    it("should find taxonomy entities by communityOfExpertise", async () => {
      taxonomyService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByCommunityOfExpertise(
        mockReply,
        TEST_IDS.communityOfExpertiseId,
        {},
        undefined,
        undefined,
        undefined,
      );

      expect(taxonomyService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
          id: TEST_IDS.communityOfExpertiseId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("patchTranslations", () => {
    it("should delegate the language and fields to the service and send the entity", async () => {
      taxonomyService.patchTranslations.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.patchTranslations(
        { params: { taxonomyId: TEST_IDS.taxonomyId } } as any,
        mockReply,
        TEST_IDS.taxonomyId,
        {
          data: { attributes: { language: "it", fields: { name: "Radice" } } },
        },
      );

      expect(taxonomyService.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.taxonomyId,
        language: "it",
        fields: { name: "Radice" },
      });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });
});
