import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { PreconditionFailedException } from "@nestjs/common";
import { buildSkillController, type SkillControllerHandlers } from "./skill.controller";

import { SkillService } from "../services/skill.service";
import { SkillDescriptor } from "../entities/skill";
import { AuditService, CacheService, AuthenticatedRequest, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { FastifyReply } from "fastify";

const SkillController = buildSkillController();

describe("SkillController", () => {
  let controller: SkillControllerHandlers;
  let skillService: Mocked<SkillService>;
  let cacheService: Mocked<CacheService>;
  let auditService: Mocked<AuditService>;

  const TEST_IDS = {
    skillId: "skill000-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
  };

  const MOCK_SKILL = {
    id: TEST_IDS.skillId,
    name: "test-name",
    description: "test-description",
    image: "test-image",
    translation: "test-translation",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };

  const MOCK_JSONAPI_RESPONSE = {
    data: {
      type: "expertise-skills",
      id: TEST_IDS.skillId,
      attributes: MOCK_SKILL,
    },
  };

  const MOCK_JSONAPI_LIST_RESPONSE = {
    data: [
      {
        type: "expertise-skills",
        id: TEST_IDS.skillId,
        attributes: MOCK_SKILL,
      },
    ],
    meta: {
      total: 1,
    },
  };

  const MOCK_POST_DTO = {
    data: {
      type: "expertise-skills",
      attributes: {
        name: "test-name",
      },
    },
  };

  const MOCK_PUT_DTO = {
    data: {
      type: "expertise-skills",
      id: TEST_IDS.skillId,
      attributes: {
        name: "test-name",
        description: "test-description",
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
    const mockSkillService = {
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
      // Phlow additions
      claim: vi.fn(),
      updateProficiency: vi.fn(),
      patchTranslations: vi.fn(),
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
      controllers: [SkillController],
      providers: [
        {
          provide: SkillService,
          useValue: mockSkillService,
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

    controller = module.get(SkillController);
    skillService = module.get<SkillService>(SkillService) as Mocked<SkillService>;
    cacheService = module.get<CacheService>(CacheService) as Mocked<CacheService>;
    auditService = module.get<AuditService>(AuditService) as Mocked<AuditService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("findAll", () => {
    it("should return a list of skill entities", async () => {
      skillService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, undefined);

      expect(skillService.find).toHaveBeenCalledWith(expect.objectContaining({ query: {} }));
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should pass search term to service", async () => {
      skillService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, "search-term", undefined, undefined);

      expect(skillService.find).toHaveBeenCalledWith(expect.objectContaining({ term: "search-term" }));
    });

    it("should pass sort to service", async () => {
      skillService.find.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findAll(mockReply, {}, undefined, undefined, "createdAt");

      expect(skillService.find).toHaveBeenCalledWith(expect.objectContaining({ sort: "createdAt" }));
    });
  });

  describe("findById", () => {
    it("should return a single skill entity", async () => {
      skillService.findById.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { skillId: TEST_IDS.skillId },
      } as AuthenticatedRequest;

      await controller.findById(requestWithParams, mockReply, TEST_IDS.skillId);

      expect(skillService.findById).toHaveBeenCalledWith({ id: TEST_IDS.skillId });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(auditService.logRead).toHaveBeenCalled();
    });
  });

  describe("create", () => {
    it("should create a new skill entity", async () => {
      skillService.createFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.create(mockReply, MOCK_POST_DTO as any);

      expect(skillService.createFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByType).toHaveBeenCalledWith("expertise-skills");
    });
  });

  describe("update", () => {
    it("should update an existing skill entity", async () => {
      skillService.putFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);
      const requestWithParams = {
        ...mockRequest,
        params: { skillId: TEST_IDS.skillId },
      } as AuthenticatedRequest;

      await controller.update(requestWithParams, mockReply, MOCK_PUT_DTO as any);

      expect(skillService.putFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("expertise-skills", TEST_IDS.skillId);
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
        params: { skillId: TEST_IDS.skillId },
      } as AuthenticatedRequest;

      await expect(controller.update(requestWithParams, mockReply, invalidDTO as any)).rejects.toThrow(
        PreconditionFailedException,
      );

      expect(skillService.putFromDTO).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    it("should delete an existing skill entity", async () => {
      skillService.delete.mockResolvedValue(undefined);
      const requestWithParams = {
        ...mockRequest,
        params: { skillId: TEST_IDS.skillId },
      } as AuthenticatedRequest;

      await controller.delete(requestWithParams, mockReply, TEST_IDS.skillId);

      expect(skillService.delete).toHaveBeenCalledWith({ id: TEST_IDS.skillId });
      expect(mockReply.send).toHaveBeenCalled();
      expect(cacheService.invalidateByElement).toHaveBeenCalledWith("expertise-skills", TEST_IDS.skillId);
    });
  });

  describe("findByTaxonomy", () => {
    it("should find skill entities by taxonomy", async () => {
      skillService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByTaxonomy(mockReply, TEST_IDS.taxonomyId, {}, undefined, undefined, undefined);

      expect(skillService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
          id: TEST_IDS.taxonomyId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("findByUser", () => {
    it("should find skill entities by user", async () => {
      skillService.findByRelated.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      await controller.findByUser(mockReply, TEST_IDS.userId, {}, undefined, undefined, undefined);

      expect(skillService.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: SkillDescriptor.relationshipKeys.user,
          id: TEST_IDS.userId,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_LIST_RESPONSE);
    });
  });

  describe("addTaxonomies", () => {
    it("should add taxonomy items to skill", async () => {
      skillService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomies(mockReply, TEST_IDS.skillId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(skillService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomies", () => {
    it("should remove taxonomy items from skill", async () => {
      skillService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomies(mockReply, TEST_IDS.skillId, {
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(skillService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addTaxonomy (single)", () => {
    it("should add single taxonomy to skill", async () => {
      skillService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addTaxonomy(mockReply, TEST_IDS.skillId, TEST_IDS.taxonomyId, { data: {} });

      expect(skillService.addToRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeTaxonomy (single)", () => {
    it("should remove single taxonomy from skill", async () => {
      skillService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeTaxonomy(mockReply, TEST_IDS.skillId, TEST_IDS.taxonomyId);

      expect(skillService.removeFromRelationshipFromDTO).toHaveBeenCalled();
      expect(mockReply.send).toHaveBeenCalled();
    });
  });

  describe("addUsers", () => {
    it("should add user items to skill", async () => {
      skillService.addToRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addUsers(mockReply, TEST_IDS.skillId, {
        data: [{ id: TEST_IDS.userId, type: "users", meta: { proficiency: "expert" } }],
      } as any);

      expect(skillService.addToRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({ id: TEST_IDS.skillId, relationship: SkillDescriptor.relationshipKeys.user }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeUsers", () => {
    it("should remove user items from skill", async () => {
      skillService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeUsers(mockReply, TEST_IDS.skillId, {
        data: [{ id: TEST_IDS.userId, type: "users" }],
      } as any);

      expect(skillService.removeFromRelationshipFromDTO).toHaveBeenCalledWith(
        expect.objectContaining({ id: TEST_IDS.skillId, relationship: SkillDescriptor.relationshipKeys.user }),
      );
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("addUser (single)", () => {
    it("should delegate the claim with its proficiency", async () => {
      skillService.claim.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.addUser(
        { params: { skillId: TEST_IDS.skillId } } as any,
        mockReply,
        TEST_IDS.skillId,
        TEST_IDS.userId,
        {
          data: { meta: { proficiency: "expert" } },
        },
      );

      expect(skillService.claim).toHaveBeenCalledWith({
        id: TEST_IDS.skillId,
        userId: TEST_IDS.userId,
        proficiency: "expert",
      });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeUser (single)", () => {
    it("should remove a single user from skill and send 204", async () => {
      skillService.removeFromRelationshipFromDTO.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.removeUser(mockReply, TEST_IDS.skillId, TEST_IDS.userId);

      expect(skillService.removeFromRelationshipFromDTO).toHaveBeenCalledWith({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        data: [{ id: TEST_IDS.userId, type: "users" }],
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("updateProficiency", () => {
    it("should delegate to the service and answer 204", async () => {
      skillService.updateProficiency.mockResolvedValue(undefined);

      await controller.updateProficiency(
        { params: { skillId: TEST_IDS.skillId } } as any,
        mockReply,
        TEST_IDS.skillId,
        TEST_IDS.userId,
        {
          data: { attributes: { proficiency: "master" } },
        },
      );

      expect(skillService.updateProficiency).toHaveBeenCalledWith({
        id: TEST_IDS.skillId,
        userId: TEST_IDS.userId,
        proficiency: "master",
      });
      expect(mockReply.send).toHaveBeenCalledWith();
    });
  });

  describe("patchTranslations", () => {
    it("should delegate the language and fields to the service and send the entity", async () => {
      skillService.patchTranslations.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await controller.patchTranslations(
        { params: { skillId: TEST_IDS.skillId } } as any,
        mockReply,
        TEST_IDS.skillId,
        {
          data: { attributes: { language: "it", fields: { name: "Competenza" } } },
        },
      );

      expect(skillService.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.skillId,
        language: "it",
        fields: { name: "Competenza" },
      });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_JSONAPI_RESPONSE);
    });
  });
});
