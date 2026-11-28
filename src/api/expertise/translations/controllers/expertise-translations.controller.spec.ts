import { CacheService, JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { Test, TestingModule } from "@nestjs/testing";
import type { FastifyReply } from "fastify";
import { Mocked, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClusterTranslationsService } from "../services/cluster-translations.service";
import { CommunityOfExpertiseTranslationsService } from "../services/community-of-expertise-translations.service";
import {
  buildExpertiseTranslationsController,
  type ExpertiseTranslationsControllerHandlers,
} from "./expertise-translations.controller";

const ExpertiseTranslationsController = buildExpertiseTranslationsController();

describe("ExpertiseTranslationsController", () => {
  let controller: ExpertiseTranslationsControllerHandlers;
  let clusterService: Mocked<ClusterTranslationsService>;
  let communityService: Mocked<CommunityOfExpertiseTranslationsService>;
  let reply: FastifyReply;

  const TEST_IDS = {
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "coe00000-0001-4000-a000-0000000000001",
  };

  const MOCK_RESPONSE = { data: { type: "clusters", id: TEST_IDS.clusterId } };

  beforeEach(async () => {
    const mockClusterService = { patchTranslations: vi.fn().mockResolvedValue(MOCK_RESPONSE) };
    const mockCommunityService = { patchTranslations: vi.fn().mockResolvedValue(MOCK_RESPONSE) };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExpertiseTranslationsController],
      providers: [
        { provide: ClusterTranslationsService, useValue: mockClusterService },
        { provide: CommunityOfExpertiseTranslationsService, useValue: mockCommunityService },
        { provide: CacheService, useValue: { invalidateByType: vi.fn(), invalidateByElement: vi.fn() } },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(ExpertiseTranslationsController);
    clusterService = module.get(ClusterTranslationsService) as Mocked<ClusterTranslationsService>;
    communityService = module.get(
      CommunityOfExpertiseTranslationsService,
    ) as Mocked<CommunityOfExpertiseTranslationsService>;
    reply = { send: vi.fn() } as unknown as FastifyReply;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("PATCH clusters/:clusterId/translations forwards language and fields", async () => {
    const request = { params: { clusterId: TEST_IDS.clusterId } } as any;
    const body = { data: { attributes: { language: "fr", fields: { name: "Amérique" } } } } as any;

    await controller.patchCluster(request, reply, TEST_IDS.clusterId, body);

    expect(clusterService.patchTranslations).toHaveBeenCalledWith({
      id: TEST_IDS.clusterId,
      language: "fr",
      fields: { name: "Amérique" },
    });
    expect(reply.send).toHaveBeenCalledWith(MOCK_RESPONSE);
  });

  it("PATCH communities-of-expertise/:communityOfExpertiseId/translations forwards language and fields", async () => {
    const request = { params: { communityOfExpertiseId: TEST_IDS.communityOfExpertiseId } } as any;
    const body = { data: { attributes: { language: "pt", fields: { name: "Comunidade" } } } } as any;

    await controller.patchCommunity(request, reply, TEST_IDS.communityOfExpertiseId, body);

    expect(communityService.patchTranslations).toHaveBeenCalledWith({
      id: TEST_IDS.communityOfExpertiseId,
      language: "pt",
      fields: { name: "Comunidade" },
    });
    expect(reply.send).toHaveBeenCalledWith(MOCK_RESPONSE);
  });
});
