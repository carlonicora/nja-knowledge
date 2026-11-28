import { JwtAuthGuard } from "@carlonicora/nestjs-neo4jsonapi";
import { Test, TestingModule } from "@nestjs/testing";
import { FastifyReply } from "fastify";
import { beforeEach, describe, expect, it, Mocked, vi } from "vitest";
import { buildAccessRequestController, type AccessRequestControllerHandlers } from "./access-request.controller";

import { AccessRequestService } from "../services/access-request.service";

const AccessRequestController = buildAccessRequestController();

describe("AccessRequestController", () => {
  let controller: AccessRequestControllerHandlers;
  let accessRequestService: Mocked<AccessRequestService>;

  const MOCK_LIST = { data: [], meta: { total: 0 } };
  const mockReply = { send: vi.fn() } as unknown as FastifyReply;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AccessRequestController],
      providers: [{ provide: AccessRequestService, useValue: { findPending: vi.fn() } }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(AccessRequestController);
    accessRequestService = module.get<AccessRequestService>(AccessRequestService) as Mocked<AccessRequestService>;
    vi.clearAllMocks();
  });

  describe("findPending", () => {
    it("sends the manager inbox", async () => {
      accessRequestService.findPending.mockResolvedValue(MOCK_LIST as any);

      await controller.findPending(mockReply, {});

      expect(accessRequestService.findPending).toHaveBeenCalledWith({ query: {} });
      expect(mockReply.send).toHaveBeenCalledWith(MOCK_LIST);
    });
  });
});
