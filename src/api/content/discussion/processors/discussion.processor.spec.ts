import { vi, describe, it, expect, beforeEach } from "vitest";
import type { Mocked } from "vitest";
import { ChunkService, SummariserService, TokenUsageService, TokenUsageType } from "@carlonicora/nestjs-neo4jsonapi";
import { ClsService } from "nestjs-cls";
import { KNOWLEDGE_JOB_NAMES } from "../../../../shared/knowledge.queues";
import { DiscussionService } from "../services/discussion.service";
import { DiscussionProcessor } from "./discussion.processor";

type DiscussionJob = Parameters<DiscussionProcessor["process"]>[0];

describe("DiscussionProcessor", () => {
  const DATA = {
    id: "discussion-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    language: "fr",
    runToken: "run-token-1",
  };
  const makeJob = (overrides: Record<string, unknown> = {}): DiscussionJob =>
    ({
      id: "job-1",
      name: KNOWLEDGE_JOB_NAMES.process.discussion,
      data: { ...DATA },
      ...overrides,
    }) as unknown as DiscussionJob;

  let clsService: Mocked<Pick<ClsService, "run" | "set" | "get">>;
  let chunkService: Mocked<Pick<ChunkService, "findChunks">>;
  let discussionService: Mocked<
    Pick<DiscussionService, "startProcessingRun" | "completeProcessingRun" | "failProcessingRun">
  >;
  let summariserService: Mocked<Pick<SummariserService, "summarise">>;
  let tokenUsageService: Mocked<Pick<TokenUsageService, "recordTokenUsage">>;
  let processor: DiscussionProcessor;
  let clsInside: boolean;
  let clsSetsInside: Array<[string, unknown]>;

  beforeEach(() => {
    clsInside = false;
    clsSetsInside = [];
    clsService = {
      run: vi.fn(async (callback: () => Promise<unknown>) => {
        clsInside = true;
        try {
          return await callback();
        } finally {
          clsInside = false;
        }
      }) as never,
      set: vi.fn((key: string, value: unknown) => {
        if (clsInside) clsSetsInside.push([key, value]);
      }) as never,
      get: vi.fn() as never,
    };
    chunkService = { findChunks: vi.fn().mockResolvedValue([]) };
    discussionService = {
      startProcessingRun: vi.fn().mockResolvedValue(true),
      completeProcessingRun: vi.fn().mockResolvedValue(true),
      failProcessingRun: vi.fn().mockResolvedValue(true),
    };
    summariserService = {
      summarise: vi.fn().mockResolvedValue({ content: "abstract", tldr: "tldr", tokens: { input: 1, output: 2 } }),
    };
    tokenUsageService = { recordTokenUsage: vi.fn().mockResolvedValue(undefined) };

    processor = new DiscussionProcessor(
      clsService as unknown as ClsService,
      chunkService as unknown as ChunkService,
      discussionService as unknown as DiscussionService,
      summariserService as unknown as SummariserService,
      tokenUsageService as unknown as TokenUsageService,
    );
  });

  it("throws for a job name it does not handle, before any work", async () => {
    await expect(processor.process(makeJob({ name: "process_other" }))).rejects.toThrow(
      "Job process_other not handled by DiscussionProcessor",
    );

    expect(clsService.run).not.toHaveBeenCalled();
    expect(discussionService.startProcessingRun).not.toHaveBeenCalled();
  });

  it("sets companyId, userId, isAutomatedJob and the payload language inside its CLS before any work", async () => {
    discussionService.startProcessingRun.mockImplementation(async () => {
      expect(clsSetsInside).toEqual(
        expect.arrayContaining([
          ["companyId", DATA.companyId],
          ["userId", DATA.userId],
          ["isAutomatedJob", true],
          ["language", "fr"],
        ]),
      );
      return true;
    });

    await processor.process(makeJob());

    expect(discussionService.startProcessingRun).toHaveBeenCalledWith({ id: DATA.id, runToken: DATA.runToken });
  });

  it("falls back to en when the payload carries no language", async () => {
    await processor.process(makeJob({ data: { ...DATA, language: undefined } }));

    expect(clsSetsInside).toContainEqual(["language", "en"]);
  });

  it("runs nothing when the run was superseded before it started", async () => {
    discussionService.startProcessingRun.mockResolvedValue(false);

    await processor.process(makeJob());

    expect(chunkService.findChunks).not.toHaveBeenCalled();
    expect(summariserService.summarise).not.toHaveBeenCalled();
    expect(tokenUsageService.recordTokenUsage).not.toHaveBeenCalled();
    expect(discussionService.completeProcessingRun).not.toHaveBeenCalled();
    expect(discussionService.failProcessingRun).not.toHaveBeenCalled();
  });

  it("starts the run, reads the chunks through ChunkService, records the usage, then completes the run", async () => {
    const chunks = [{ id: "chunk-1" }] as never;
    chunkService.findChunks.mockResolvedValue(chunks);

    await processor.process(makeJob());

    expect(chunkService.findChunks).toHaveBeenCalledWith({ id: DATA.id, nodeType: "Discussion" });
    expect(summariserService.summarise).toHaveBeenCalledWith({ chunks });
    expect(tokenUsageService.recordTokenUsage).toHaveBeenCalledWith({
      tokens: { input: 1, output: 2 },
      type: TokenUsageType.Summariser,
      relationshipId: DATA.id,
      relationshipType: "Discussion",
    });
    expect(discussionService.completeProcessingRun).toHaveBeenCalledWith({
      id: DATA.id,
      runToken: DATA.runToken,
      abstract: "abstract",
      tldr: "tldr",
    });
    const startOrder = discussionService.startProcessingRun.mock.invocationCallOrder[0];
    const readOrder = chunkService.findChunks.mock.invocationCallOrder[0];
    const completeOrder = discussionService.completeProcessingRun.mock.invocationCallOrder[0];
    expect(startOrder).toBeLessThan(readOrder);
    expect(readOrder).toBeLessThan(completeOrder);
    expect(discussionService.failProcessingRun).not.toHaveBeenCalled();
  });

  it("fails the run through its service and does not rethrow when the work fails", async () => {
    summariserService.summarise.mockRejectedValue(new Error("boom"));

    await expect(processor.process(makeJob())).resolves.toBeUndefined();

    expect(discussionService.failProcessingRun).toHaveBeenCalledWith({ id: DATA.id, runToken: DATA.runToken });
    expect(discussionService.completeProcessingRun).not.toHaveBeenCalled();
  });

  describe("failed worker event", () => {
    it("fails the run inside its own CLS", async () => {
      let setsWhenFailed: Array<[string, unknown]> = [];
      discussionService.failProcessingRun.mockImplementation(async () => {
        expect(clsInside).toBe(true);
        setsWhenFailed = [...clsSetsInside];
        return true;
      });

      await processor.onFailed(makeJob(), new Error("stalled"));

      expect(clsService.run).toHaveBeenCalledTimes(1);
      expect(discussionService.failProcessingRun).toHaveBeenCalledWith({ id: DATA.id, runToken: DATA.runToken });
      expect(setsWhenFailed).toEqual(
        expect.arrayContaining([
          ["companyId", DATA.companyId],
          ["userId", DATA.userId],
          ["isAutomatedJob", true],
          ["language", "fr"],
        ]),
      );
    });

    it("ignores a job with no record id", async () => {
      await processor.onFailed(makeJob({ data: { companyId: DATA.companyId, userId: DATA.userId } }), new Error("x"));
      await processor.onFailed(makeJob({ data: undefined }), new Error("x"));

      expect(clsService.run).not.toHaveBeenCalled();
      expect(discussionService.failProcessingRun).not.toHaveBeenCalled();
    });

    it("ignores a job name it does not handle", async () => {
      await processor.onFailed(makeJob({ name: "process_other" }), new Error("x"));

      expect(discussionService.failProcessingRun).not.toHaveBeenCalled();
    });

    it("never throws, even when the failure write fails", async () => {
      discussionService.failProcessingRun.mockRejectedValue(new Error("neo4j down"));

      await expect(processor.onFailed(makeJob(), new Error("stalled"))).resolves.toBeUndefined();
      await expect(
        processor.onFailed(undefined as unknown as DiscussionJob, undefined as never),
      ).resolves.toBeUndefined();
    });
  });

  it("keeps the worker options and adds maxStalledCount 0 (no stall rerun of a billed job)", () => {
    expect(Reflect.getMetadata("bullmq:worker_metadata", DiscussionProcessor)).toEqual({
      concurrency: 10,
      lockDuration: 60000,
      maxStalledCount: 0,
    });
  });
});
