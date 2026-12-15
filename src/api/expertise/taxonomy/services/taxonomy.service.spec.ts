import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { BadRequestException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { TaxonomyService } from "./taxonomy.service";
import { TaxonomyRepository } from "../repositories/taxonomy.repository";
import { TaxonomyDescriptor, Taxonomy } from "../entities/taxonomy";
import { AbstractService, AuditService, JsonApiService, Company } from "@carlonicora/nestjs-neo4jsonapi";

describe("TaxonomyService", () => {
  let service: TaxonomyService;
  let repository: Mocked<TaxonomyRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    parentId: "taxonomy-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
  };

  const MOCK_TAXONOMY = {
    id: TEST_IDS.taxonomyId,
    type: "taxonomies",
    name: "test-name",
    description: "test-description",
    translation: "test-translation",
    communityOfExpertise: { id: TEST_IDS.communityOfExpertiseId },
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  } as Taxonomy;

  /** A create/put payload that satisfies the taxonomy invariants. */
  const VALID_DTO = {
    id: TEST_IDS.taxonomyId,
    type: "taxonomies",
    attributes: {},
    relationships: {
      communityofexpertise: { data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise" } },
    },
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
      // Phlow additions
      hasParent: vi.fn().mockResolvedValue(false),
      hasChildren: vi.fn().mockResolvedValue(false),
      isInCompany: vi.fn().mockResolvedValue(true),
      managesCommunity: vi.fn().mockResolvedValue(true),
      userCan: vi.fn().mockResolvedValue(true),
      patchTranslations: vi.fn().mockResolvedValue(undefined),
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
        TaxonomyService,
        {
          provide: TaxonomyRepository,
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

    service = module.get<TaxonomyService>(TaxonomyService);
    repository = module.get<TaxonomyRepository>(TaxonomyRepository) as Mocked<TaxonomyRepository>;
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
    it("should return a list of taxonomy entities", async () => {
      repository.find.mockResolvedValue([MOCK_TAXONOMY]);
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

    it("should pass orderBy to repository", async () => {
      repository.find.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      await service.find({ query: {}, orderBy: "createdAt" });

      expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ orderBy: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single taxonomy entity", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.findById({ id: TEST_IDS.taxonomyId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.taxonomyId });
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
    it("should create a new taxonomy entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.create({
        id: TEST_IDS.taxonomyId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.taxonomyId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.createFromDTO({ data: VALID_DTO });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing taxonomy entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.put({
        id: TEST_IDS.taxonomyId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.taxonomyId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.putFromDTO({ data: VALID_DTO });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing taxonomy entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patch({
        id: TEST_IDS.taxonomyId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.taxonomyId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.taxonomyId,
          type: "taxonomies",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing taxonomy entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_TAXONOMY,
        company: { id: TEST_IDS.companyId } as Company,
      });
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.taxonomyId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.taxonomyId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.taxonomyId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_TAXONOMY,
        company: { id: "different-company-id" } as Company,
      });

      await expect(service.delete({ id: TEST_IDS.taxonomyId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - parent", () => {
    it("should find taxonomy entities by parent ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_TAXONOMY]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: TaxonomyDescriptor.relationshipKeys.parent,
          id: TEST_IDS.parentId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no taxonomy entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.parent,
        id: TEST_IDS.parentId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - communityOfExpertise", () => {
    it("should find taxonomy entities by communityOfExpertise ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_TAXONOMY]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
          id: TEST_IDS.communityOfExpertiseId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no taxonomy entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: TaxonomyDescriptor.relationshipKeys.communityOfExpertise,
        id: TEST_IDS.communityOfExpertiseId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  // ---------------------------------------------------------------------------
  // Phlow invariants
  // ---------------------------------------------------------------------------

  describe("createFromDTO - invariants", () => {
    it("should reject a taxonomy with no community of expertise", async () => {
      await expect(
        service.createFromDTO({ data: { id: TEST_IDS.taxonomyId, type: "taxonomies", attributes: {} } }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("should accept the camelCase relationship key too", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.createFromDTO({
        data: {
          id: TEST_IDS.taxonomyId,
          type: "taxonomies",
          attributes: {},
          relationships: {
            communityOfExpertise: {
              data: { id: TEST_IDS.communityOfExpertiseId, type: "communities-of-expertise" },
            },
          },
        },
      });

      expect(repository.managesCommunity).toHaveBeenCalledWith({
        communityOfExpertiseId: TEST_IDS.communityOfExpertiseId,
      });
      expect(repository.create).toHaveBeenCalled();
    });

    it("should reject a non-manager of the community", async () => {
      repository.managesCommunity.mockResolvedValue(false);

      await expect(service.createFromDTO({ data: VALID_DTO })).rejects.toThrow(ForbiddenException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("should reject a parent that is itself a child (two levels only)", async () => {
      repository.hasParent.mockResolvedValue(true);

      await expect(
        service.createFromDTO({
          data: {
            ...VALID_DTO,
            relationships: {
              ...VALID_DTO.relationships,
              parent: { data: { id: "another-taxonomy-id", type: "taxonomies" } },
            },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.hasParent).toHaveBeenCalledWith({ id: "another-taxonomy-id" });
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe("putFromDTO - invariants", () => {
    const WITH_PARENT = {
      ...VALID_DTO,
      relationships: {
        ...VALID_DTO.relationships,
        parent: { data: { id: "another-taxonomy-id", type: "taxonomies" } },
      },
    };

    it("should throw NotFoundException when the taxonomy does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.putFromDTO({ data: VALID_DTO })).rejects.toThrow(NotFoundException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("should reject a non-manager of the current community", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.managesCommunity.mockResolvedValue(false);

      await expect(service.putFromDTO({ data: VALID_DTO })).rejects.toThrow(ForbiddenException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("should reject giving a parent to a taxonomy that has children", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.hasChildren.mockResolvedValue(true);

      await expect(service.putFromDTO({ data: WITH_PARENT })).rejects.toThrow(BadRequestException);
      expect(repository.hasChildren).toHaveBeenCalledWith({ id: TEST_IDS.taxonomyId });
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("should reject a parent that is itself a child", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.hasChildren.mockResolvedValue(false);
      repository.hasParent.mockResolvedValue(true);

      await expect(service.putFromDTO({ data: WITH_PARENT })).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("cross-community and cross-company ids", () => {
    const OTHER_COE = "coe00000-0002-4000-a000-0000000000002";

    it("refuses moving a taxonomy into a community the caller does not manage", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.managesCommunity.mockImplementation(
        async ({ communityOfExpertiseId }) => communityOfExpertiseId !== OTHER_COE,
      );

      await expect(
        service.putFromDTO({
          data: {
            ...VALID_DTO,
            relationships: { communityofexpertise: { data: { id: OTHER_COE, type: "communities-of-expertise" } } },
          },
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(repository.managesCommunity).toHaveBeenCalledWith({ communityOfExpertiseId: OTHER_COE });
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("refuses a parent taxonomy of another company on create", async () => {
      repository.isInCompany.mockResolvedValue(false);

      await expect(
        service.createFromDTO({
          data: {
            ...VALID_DTO,
            relationships: {
              ...VALID_DTO.relationships,
              parent: { data: { id: "foreign-taxonomy-id", type: "taxonomies" } },
            },
          },
        }),
      ).rejects.toThrow(BadRequestException);

      expect(repository.isInCompany).toHaveBeenCalledWith({ id: "foreign-taxonomy-id" });
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("refuses a parent taxonomy of another company on update", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.isInCompany.mockResolvedValue(false);

      await expect(
        service.putFromDTO({
          data: {
            ...VALID_DTO,
            relationships: {
              ...VALID_DTO.relationships,
              parent: { data: { id: "foreign-taxonomy-id", type: "taxonomies" } },
            },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("delete - invariants", () => {
    it("should reject a non-manager of the community", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.managesCommunity.mockResolvedValue(false);

      await expect(service.delete({ id: TEST_IDS.taxonomyId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("patchTranslations", () => {
    it("should merge the language into the stored translation JSON", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_TAXONOMY,
        translation: JSON.stringify({ fr: { name: "Racine" } }),
      });
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchTranslations({
        id: TEST_IDS.taxonomyId,
        language: "it",
        fields: { name: "Radice" },
      });

      expect(repository.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.taxonomyId,
        translation: JSON.stringify({ fr: { name: "Racine" }, it: { name: "Radice" } }),
      });
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("should throw NotFoundException when the taxonomy does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.patchTranslations({ id: TEST_IDS.taxonomyId, language: "it", fields: {} })).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.patchTranslations).not.toHaveBeenCalled();
    });

    it("should reject a non-manager of the community", async () => {
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
      repository.managesCommunity.mockResolvedValue(false);

      await expect(service.patchTranslations({ id: TEST_IDS.taxonomyId, language: "it", fields: {} })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.patchTranslations).not.toHaveBeenCalled();
    });
  });

  describe("patchFromDTO", () => {
    let patchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      patchSpy = vi.spyOn(AbstractService.prototype, "patchFromDTO").mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      repository.findById.mockResolvedValue(MOCK_TAXONOMY);
    });

    afterEach(() => vi.restoreAllMocks());

    const patchDto = { id: TEST_IDS.taxonomyId, type: "taxonomies", attributes: { name: "x" } };

    it("refuses a PATCH by a user the PUT check refuses", async () => {
      repository.managesCommunity.mockResolvedValue(false);

      await expect(service.patchFromDTO({ data: patchDto })).rejects.toThrow(ForbiddenException);
      expect(patchSpy).not.toHaveBeenCalled();
    });

    it("throws NotFoundException for a missing taxonomy", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.patchFromDTO({ data: patchDto })).rejects.toThrow(NotFoundException);
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });
});
