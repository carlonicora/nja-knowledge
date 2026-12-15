import { vi, describe, it, expect, beforeEach, afterEach, Mocked } from "vitest";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { BadRequestException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { SkillService } from "./skill.service";
import { SkillRepository } from "../repositories/skill.repository";
import { SkillDescriptor, Skill } from "../entities/skill";
import { AbstractService, AuditService, JsonApiService, Company } from "@carlonicora/nestjs-neo4jsonapi";

describe("SkillService", () => {
  let service: SkillService;
  let repository: Mocked<SkillRepository>;
  let jsonApiService: Mocked<JsonApiService>;
  let clsService: Mocked<ClsService>;

  const TEST_IDS = {
    skillId: "skill000-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
  };

  const MOCK_SKILL = {
    id: TEST_IDS.skillId,
    type: "expertise-skills",
    name: "test-name",
    description: "test-description",
    image: "test-image",
    translation: "test-translation",
    taxonomy: [{ id: TEST_IDS.taxonomyId }],
    createdAt: new Date("2024-01-01T00:00:00.000Z"),
    updatedAt: new Date("2024-01-01T00:00:00.000Z"),
  } as Skill;

  /** A create/put payload that satisfies the skill invariants. */
  const VALID_DTO = {
    id: TEST_IDS.skillId,
    type: "expertise-skills",
    attributes: {},
    relationships: {
      taxonomies: { data: [{ id: TEST_IDS.taxonomyId, type: "taxonomies" }] },
    },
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
      managesAnyTaxonomyCommunity: vi.fn().mockResolvedValue(true),
      updateProficiency: vi.fn().mockResolvedValue(undefined),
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
        SkillService,
        {
          provide: SkillRepository,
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

    service = module.get<SkillService>(SkillService);
    repository = module.get<SkillRepository>(SkillRepository) as Mocked<SkillRepository>;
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
    it("should return a list of skill entities", async () => {
      repository.find.mockResolvedValue([MOCK_SKILL]);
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
    it("should return a single skill entity", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.findById({ id: TEST_IDS.skillId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.skillId });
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
    it("should create a new skill entity", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.create({
        id: TEST_IDS.skillId,
      });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.skillId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("createFromDTO", () => {
    it("should create entity from JSON:API DTO", async () => {
      repository.create.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.createFromDTO({ data: VALID_DTO });

      expect(repository.create).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("put", () => {
    it("should update an existing skill entity", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.put({
        id: TEST_IDS.skillId,
      });

      expect(repository.put).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.skillId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("putFromDTO", () => {
    it("should update entity from JSON:API DTO", async () => {
      repository.put.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.putFromDTO({ data: VALID_DTO });

      expect(repository.put).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patch", () => {
    it("should partially update an existing skill entity", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patch({
        id: TEST_IDS.skillId,
      });

      expect(repository.patch).toHaveBeenCalledWith(expect.objectContaining({ id: TEST_IDS.skillId }));
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("patchFromDTO", () => {
    it("should partially update entity from JSON:API DTO", async () => {
      repository.patch.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchFromDTO({
        data: {
          id: TEST_IDS.skillId,
          type: "expertise-skills",
          attributes: {},
        },
      });

      expect(repository.patch).toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("delete", () => {
    it("should delete an existing skill entity", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_SKILL,
        company: { id: TEST_IDS.companyId } as Company,
      });
      repository.delete.mockResolvedValue(undefined);

      await service.delete({ id: TEST_IDS.skillId });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.skillId });
      expect(repository.delete).toHaveBeenCalledWith({ id: TEST_IDS.skillId });
    });

    it("should throw NotFoundException when entity does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.delete({ id: "non-existent-id" })).rejects.toThrow(NotFoundException);
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should refuse a delete by somebody who manages none of the skill's taxonomy communities", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(service.delete({ id: TEST_IDS.skillId })).rejects.toThrow(ForbiddenException);
      expect(repository.managesAnyTaxonomyCommunity).toHaveBeenCalledWith({ taxonomyIds: [TEST_IDS.taxonomyId] });
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException when user does not have access", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_SKILL,
        company: { id: "different-company-id" } as Company,
      });

      await expect(service.delete({ id: TEST_IDS.skillId })).rejects.toThrow(ForbiddenException);
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("findByRelated - taxonomy", () => {
    it("should find skill entities by taxonomy ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_SKILL]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
          id: TEST_IDS.taxonomyId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no skill entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        id: TEST_IDS.taxonomyId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("findByRelated - user", () => {
    it("should find skill entities by user ID", async () => {
      repository.findByRelated.mockResolvedValue([MOCK_SKILL]);
      jsonApiService.buildList.mockResolvedValue(MOCK_JSONAPI_LIST_RESPONSE);

      const result = await service.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.user,
        id: TEST_IDS.userId,
        query: {},
      });

      expect(repository.findByRelated).toHaveBeenCalledWith(
        expect.objectContaining({
          relationship: SkillDescriptor.relationshipKeys.user,
          id: TEST_IDS.userId,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_LIST_RESPONSE);
    });

    it("should return empty list when no skill entities found", async () => {
      repository.findByRelated.mockResolvedValue([]);
      jsonApiService.buildList.mockResolvedValue({ data: [], meta: { total: 0 } });

      const result = await service.findByRelated({
        relationship: SkillDescriptor.relationshipKeys.user,
        id: TEST_IDS.userId,
        query: {},
      });

      expect(result).toEqual({ data: [], meta: { total: 0 } });
    });
  });

  describe("addToRelationshipFromDTO - taxonomy", () => {
    it("should add taxonomy items to skill", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.addToRelationshipFromDTO({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  // The taxonomies a skill is COMPOSED_BY define who owns it, so retagging it is
  // a manager act. The `user` relationship is the claim path and keeps its own rule.
  describe("relationship guards", () => {
    it("should refuse adding a taxonomy without a manager of one of its communities", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.addToRelationshipFromDTO({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
          data: [{ id: TEST_IDS.taxonomyId, type: "taxonomies" }],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.addToRelationship).not.toHaveBeenCalled();
    });

    it("should refuse removing a taxonomy without a manager of one of its communities", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.removeFromRelationshipFromDTO({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
          data: [{ id: TEST_IDS.taxonomyId, type: "taxonomies" }],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.removeFromRelationship).not.toHaveBeenCalled();
    });
  });

  // SKL-02 on the batch `users` routes and the single remove: own claim only, unless a manager.
  describe("user relationship guards", () => {
    it("should refuse batch-adding another user's claim without a manager of the skill", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.addToRelationshipFromDTO({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.user,
          data: [
            { id: TEST_IDS.userId, type: "users", meta: { proficiency: "aware" } },
            { id: "another-user", type: "users", meta: { proficiency: "master" } },
          ],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.addToRelationship).not.toHaveBeenCalled();
    });

    it("should refuse removing another user's claim without a manager of the skill", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.removeFromRelationshipFromDTO({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.user,
          data: [{ id: "another-user", type: "users" }],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.removeFromRelationship).not.toHaveBeenCalled();
    });

    it("should refuse a user relationship change without a CLS user", async () => {
      clsService.get.mockImplementation(() => undefined);

      await expect(
        service.removeFromRelationshipFromDTO({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.user,
          data: [{ id: TEST_IDS.userId, type: "users" }],
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.removeFromRelationship).not.toHaveBeenCalled();
    });

    it("should let a skill manager remove another user's claim", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        data: [{ id: "another-user", type: "users" }],
      });

      expect(repository.managesAnyTaxonomyCommunity).toHaveBeenCalledWith({ taxonomyIds: [TEST_IDS.taxonomyId] });
      expect(repository.removeFromRelationship).toHaveBeenCalled();
    });
  });

  describe("claim", () => {
    it("writes the holder's own claim through the generic relationship path with the proficiency", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.claim({ id: TEST_IDS.skillId, proficiency: "expert" });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.user,
          items: [{ id: TEST_IDS.userId, edgeProps: { proficiency: "expert" } }],
        }),
      );
      expect(repository.managesAnyTaxonomyCommunity).not.toHaveBeenCalled();
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("refuses a claim on someone else's behalf without a manager of a taxonomy community", async () => {
      clsService.get.mockImplementation((key: string) => (key === "userId" ? TEST_IDS.userId : undefined));
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.claim({ id: TEST_IDS.skillId, userId: "someone-else", proficiency: "aware" }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.addToRelationship).not.toHaveBeenCalled();
    });
  });

  describe("removeFromRelationshipFromDTO - taxonomy", () => {
    it("should remove taxonomy items from skill", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.taxonomy,
        data: [{ id: TEST_IDS.taxonomyId, type: "taxonomy" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.taxonomy,
          itemIds: [TEST_IDS.taxonomyId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  describe("removeFromRelationshipFromDTO - user", () => {
    it("should remove user items from skill", async () => {
      repository.removeFromRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.removeFromRelationshipFromDTO({
        id: TEST_IDS.skillId,
        relationship: SkillDescriptor.relationshipKeys.user,
        data: [{ id: TEST_IDS.userId, type: "user" }],
      });

      expect(repository.removeFromRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          relationship: SkillDescriptor.relationshipKeys.user,
          itemIds: [TEST_IDS.userId],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });
  });

  // ---------------------------------------------------------------------------
  // Phlow invariants
  // ---------------------------------------------------------------------------

  describe("createFromDTO - invariants", () => {
    it("should reject a skill with no taxonomy", async () => {
      await expect(
        service.createFromDTO({ data: { id: TEST_IDS.skillId, type: "expertise-skills", attributes: {} } }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("should reject a user who manages none of the taxonomy communities", async () => {
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(service.createFromDTO({ data: VALID_DTO })).rejects.toThrow(ForbiddenException);
      expect(repository.managesAnyTaxonomyCommunity).toHaveBeenCalledWith({ taxonomyIds: [TEST_IDS.taxonomyId] });
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe("putFromDTO - invariants", () => {
    it("should reject a skill left with no taxonomy", async () => {
      await expect(
        service.putFromDTO({ data: { id: TEST_IDS.skillId, type: "expertise-skills", attributes: {} } }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.put).not.toHaveBeenCalled();
    });

    it("should reject a user who manages none of the taxonomy communities", async () => {
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(service.putFromDTO({ data: VALID_DTO })).rejects.toThrow(ForbiddenException);
      expect(repository.put).not.toHaveBeenCalled();
    });
  });

  describe("claim", () => {
    it("should add the HAS_SKILL edge with the proficiency meta", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.claim({ id: TEST_IDS.skillId, userId: TEST_IDS.userId, proficiency: "expert" });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          id: TEST_IDS.skillId,
          items: [{ id: TEST_IDS.userId, edgeProps: { proficiency: "expert" } }],
        }),
      );
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("should default to the current user when no userId is given", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      await service.claim({ id: TEST_IDS.skillId, proficiency: "aware" });

      expect(repository.addToRelationship).toHaveBeenCalledWith(
        expect.objectContaining({
          items: [{ id: TEST_IDS.userId, edgeProps: { proficiency: "aware" } }],
        }),
      );
    });

    // SKL-02: claiming a skill for yourself stays open to everyone.
    it("should not ask for a manager check on a self-claim", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.claim({ id: TEST_IDS.skillId, userId: TEST_IDS.userId, proficiency: "expert" });

      expect(repository.managesAnyTaxonomyCommunity).not.toHaveBeenCalled();
    });

    it("should refuse a claim made on somebody else's behalf by a non-manager", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.claim({ id: TEST_IDS.skillId, userId: "another-user", proficiency: "expert" }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.addToRelationship).not.toHaveBeenCalled();
    });

    it("should let a taxonomy-community manager claim on somebody else's behalf", async () => {
      repository.addToRelationship.mockResolvedValue(undefined);
      repository.findById.mockResolvedValue(MOCK_SKILL as any);
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);

      await service.claim({ id: TEST_IDS.skillId, userId: "another-user", proficiency: "expert" });

      expect(repository.managesAnyTaxonomyCommunity).toHaveBeenCalledWith({ taxonomyIds: [TEST_IDS.taxonomyId] });
      expect(repository.addToRelationship).toHaveBeenCalled();
    });

    it("should reject a claim without a proficiency", async () => {
      await expect(service.claim({ id: TEST_IDS.skillId, userId: TEST_IDS.userId })).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.addToRelationship).not.toHaveBeenCalled();
    });
  });

  describe("updateProficiency", () => {
    it("should let a user change their own proficiency without a manager check", async () => {
      await service.updateProficiency({
        id: TEST_IDS.skillId,
        userId: TEST_IDS.userId,
        proficiency: "master",
      });

      expect(repository.managesAnyTaxonomyCommunity).not.toHaveBeenCalled();
      expect(repository.updateProficiency).toHaveBeenCalledWith({
        id: TEST_IDS.skillId,
        userId: TEST_IDS.userId,
        proficiency: "master",
      });
    });

    it("should require a taxonomy-community manager to change someone else's proficiency", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(
        service.updateProficiency({ id: TEST_IDS.skillId, userId: "another-user", proficiency: "master" }),
      ).rejects.toThrow(ForbiddenException);
      expect(repository.updateProficiency).not.toHaveBeenCalled();
    });

    it("should allow a taxonomy-community manager to change someone else's proficiency", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL);

      await service.updateProficiency({ id: TEST_IDS.skillId, userId: "another-user", proficiency: "skilled" });

      expect(repository.managesAnyTaxonomyCommunity).toHaveBeenCalledWith({ taxonomyIds: [TEST_IDS.taxonomyId] });
      expect(repository.updateProficiency).toHaveBeenCalled();
    });

    it("should throw NotFoundException when the skill does not exist", async () => {
      repository.findById.mockResolvedValue(null);

      await expect(
        service.updateProficiency({ id: TEST_IDS.skillId, userId: "another-user", proficiency: "skilled" }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("patchTranslations", () => {
    it("should merge the language into the stored translation JSON", async () => {
      repository.findById.mockResolvedValue({
        ...MOCK_SKILL,
        translation: JSON.stringify({ fr: { name: "Compétence" } }),
      });
      jsonApiService.buildSingle.mockResolvedValue(MOCK_JSONAPI_RESPONSE);

      const result = await service.patchTranslations({
        id: TEST_IDS.skillId,
        language: "it",
        fields: { name: "Competenza" },
      });

      expect(repository.patchTranslations).toHaveBeenCalledWith({
        id: TEST_IDS.skillId,
        translation: JSON.stringify({ fr: { name: "Compétence" }, it: { name: "Competenza" } }),
      });
      expect(result).toEqual(MOCK_JSONAPI_RESPONSE);
    });

    it("should reject a user who manages none of the taxonomy communities", async () => {
      repository.findById.mockResolvedValue(MOCK_SKILL);
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(service.patchTranslations({ id: TEST_IDS.skillId, language: "it", fields: {} })).rejects.toThrow(
        ForbiddenException,
      );
      expect(repository.patchTranslations).not.toHaveBeenCalled();
    });
  });

  describe("patchFromDTO", () => {
    let patchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      patchSpy = vi.spyOn(AbstractService.prototype, "patchFromDTO").mockResolvedValue(MOCK_JSONAPI_RESPONSE as any);
      repository.findById.mockResolvedValue(MOCK_SKILL);
    });

    afterEach(() => vi.restoreAllMocks());

    it("refuses a PATCH by a user the PUT check refuses", async () => {
      repository.managesAnyTaxonomyCommunity.mockResolvedValue(false);

      await expect(service.patchFromDTO({ data: VALID_DTO })).rejects.toThrow(ForbiddenException);
      expect(patchSpy).not.toHaveBeenCalled();
    });

    it("without taxonomies, checks the skill's current taxonomies", async () => {
      const STORED_TAXONOMY = "taxonomy-0009-4000-a000-0000000000009";
      repository.findById.mockResolvedValue({ ...MOCK_SKILL, taxonomy: [{ id: STORED_TAXONOMY }] } as Skill);

      await service.patchFromDTO({
        data: { id: TEST_IDS.skillId, type: "expertise-skills", attributes: { name: "x" } },
      });

      expect(repository.findById).toHaveBeenCalledWith({ id: TEST_IDS.skillId });
      expect(repository.managesAnyTaxonomyCommunity).toHaveBeenCalledWith({ taxonomyIds: [STORED_TAXONOMY] });
      expect(patchSpy).toHaveBeenCalled();
    });

    it("refuses an empty taxonomies array", async () => {
      await expect(
        service.patchFromDTO({
          data: {
            id: TEST_IDS.skillId,
            type: "expertise-skills",
            attributes: {},
            relationships: { taxonomies: { data: [] } },
          },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(patchSpy).not.toHaveBeenCalled();
    });
  });
});
