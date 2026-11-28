import { JsonApiService } from "@carlonicora/nestjs-neo4jsonapi";
import { ForbiddenException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ClsService } from "nestjs-cls";
import { Mocked, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessCypher } from "../../access/access.cypher";
import {
  CommunityOfExpertise,
  CommunityOfExpertiseDescriptor,
} from "../../community-of-expertise/entities/community-of-expertise";
import { CommunityOfExpertiseTranslationsRepository } from "../repositories/community-of-expertise-translations.repository";
import { CommunityOfExpertiseTranslationsService } from "./community-of-expertise-translations.service";

describe("CommunityOfExpertiseTranslationsService", () => {
  let service: CommunityOfExpertiseTranslationsService;
  let repository: Mocked<CommunityOfExpertiseTranslationsRepository>;
  let jsonApiService: Mocked<JsonApiService>;

  const COMMUNITY_ID = "coe00000-0001-4000-a000-0000000000001";
  const MOCK_RESPONSE = { data: { type: "communities-of-expertise", id: COMMUNITY_ID } };
  const community = (translation?: string): CommunityOfExpertise =>
    ({ id: COMMUNITY_ID, translation }) as CommunityOfExpertise;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunityOfExpertiseTranslationsService,
        {
          provide: CommunityOfExpertiseTranslationsRepository,
          useValue: { userCan: vi.fn(), findById: vi.fn(), patch: vi.fn() },
        },
        {
          provide: JsonApiService,
          useValue: { buildSingle: vi.fn().mockResolvedValue(MOCK_RESPONSE), buildList: vi.fn() },
        },
        { provide: ClsService, useValue: { get: vi.fn() } },
      ],
    }).compile();

    service = module.get(CommunityOfExpertiseTranslationsService);
    repository = module.get(
      CommunityOfExpertiseTranslationsRepository,
    ) as Mocked<CommunityOfExpertiseTranslationsRepository>;
    jsonApiService = module.get(JsonApiService) as Mocked<JsonApiService>;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("guards with AccessCypher.communityManaged", async () => {
    repository.userCan.mockResolvedValue(true);
    repository.findById.mockResolvedValue(community());

    await service.patchTranslations({ id: COMMUNITY_ID, language: "pt", fields: { description: "{}" } });

    expect(repository.userCan).toHaveBeenCalledWith({ id: COMMUNITY_ID, predicate: AccessCypher.communityManaged });
  });

  it("throws ForbiddenException when the user does not manage the community", async () => {
    repository.userCan.mockResolvedValue(false);

    await expect(service.patchTranslations({ id: COMMUNITY_ID, language: "pt", fields: {} })).rejects.toThrow(
      ForbiddenException,
    );
    expect(repository.patch).not.toHaveBeenCalled();
  });

  it("merges the new language into the stored translation map", async () => {
    repository.userCan.mockResolvedValue(true);
    repository.findById.mockResolvedValue(community());

    await service.patchTranslations({ id: COMMUNITY_ID, language: "pt", fields: { name: "Comunidade" } });

    const patched = repository.patch.mock.calls[0][0] as { id: string; translation: string };
    expect(JSON.parse(patched.translation)).toEqual({ pt: { name: "Comunidade" } });
  });

  it("returns the reloaded community as JSON:API", async () => {
    repository.userCan.mockResolvedValue(true);
    const reloaded = community(JSON.stringify({ pt: {} }));
    repository.findById.mockResolvedValueOnce(community()).mockResolvedValueOnce(reloaded);

    const result = await service.patchTranslations({ id: COMMUNITY_ID, language: "pt", fields: {} });

    expect(jsonApiService.buildSingle).toHaveBeenCalledWith(CommunityOfExpertiseDescriptor.model, reloaded);
    expect(result).toEqual(MOCK_RESPONSE);
  });
});
