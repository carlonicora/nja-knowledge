import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ClsService } from "nestjs-cls";
import { ChunkService, SummariserService, TokenUsageService, TokenUsageType } from "@carlonicora/nestjs-neo4jsonapi";
import { ContentLanguage } from "../../../../shared";
import { KNOWLEDGE_JOB_NAMES, KNOWLEDGE_QUEUE_IDS } from "../../../../shared/knowledge.queues";
import { discussionMeta } from "../entities/discussion.meta";
import { DiscussionService } from "../services/discussion.service";

interface DiscussionJobData {
  id: string;
  companyId: string;
  userId: string;
  language?: string;
  runToken: string;
}

/**
 * Finalises a discussion once the library has graphed its chunks: summarises the chunks, records the
 * token usage, stores the abstract and tl;dr, and moves aiStatus from Summarising to Completed.
 *
 * The run is claimed before the job is added (the library's `ChunkService.enqueueContentFinalisation`,
 * once every chunk is done), and the job carries its run token. Every write of the run names that
 * token, so a run superseded by a re-chunk or a re-graph writes nothing; when the start write lands
 * nothing, the run is not ours and the summariser is never called.
 *
 * No retries: the summariser bills model calls, so the queue keeps BullMQ's single attempt and the
 * worker sets `maxStalledCount: 0`. Every failure ends as aiStatus Failed for the run (written and
 * sent to the discussion's company through DiscussionService): an error in the work is caught in
 * `process()`, which returns; a job that fails outside it (a stall) is ended by `onFailed`, which
 * never throws.
 */
@Processor(KNOWLEDGE_QUEUE_IDS.DISCUSSION, { concurrency: 10, lockDuration: 60000, maxStalledCount: 0 })
export class DiscussionProcessor extends WorkerHost {
  private readonly logger = new Logger(DiscussionProcessor.name);

  constructor(
    private readonly clsService: ClsService,
    private readonly chunkService: ChunkService,
    private readonly discussionService: DiscussionService,
    private readonly summariserService: SummariserService,
    private readonly tokenUsageService: TokenUsageService,
  ) {
    super();
  }

  async process(job: Job<DiscussionJobData>): Promise<void> {
    if (job.name !== KNOWLEDGE_JOB_NAMES.process.discussion) {
      throw new Error(`Job ${job.name} not handled by DiscussionProcessor`);
    }

    await this.clsService.run(async () => {
      const { id, companyId, userId, language, runToken } = job.data;
      this.clsService.set("companyId", companyId);
      this.clsService.set("userId", userId);
      this.clsService.set("isAutomatedJob", true);
      this.clsService.set("language", language ?? ContentLanguage.en);

      try {
        if (!(await this.discussionService.startProcessingRun({ id, runToken }))) {
          this.logger.log(`Discussion ${id} job ${job.id}: run superseded before it started, nothing to do`);
          return;
        }

        const chunks = await this.chunkService.findChunks({ id, nodeType: discussionMeta.labelName });
        const { content, tldr, tokens } = await this.summariserService.summarise({ chunks });

        await this.tokenUsageService.recordTokenUsage({
          tokens,
          type: TokenUsageType.Summariser,
          relationshipId: id,
          relationshipType: discussionMeta.labelName,
        });

        if (await this.discussionService.completeProcessingRun({ id, runToken, abstract: content, tldr })) {
          this.logger.log(`Discussion ${id} processing completed`);
        } else {
          this.logger.log(`Discussion ${id} job ${job.id}: run superseded, result discarded`);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(`Discussion ${id} job ${job.id} processing failed: ${message}`);
        await this.discussionService.failProcessingRun({ id, runToken });
      }
    });
  }

  @OnWorkerEvent("active")
  onActive(job: Job<DiscussionJobData>) {
    this.logger.log(`Processing discussion job ${job.id} for discussion ${job.data.id}`);
  }

  /** Ends a job that failed outside `process()` (a stall): fails the discussion's run. Never throws. */
  @OnWorkerEvent("failed")
  async onFailed(job: Job<DiscussionJobData>, error: Error): Promise<void> {
    try {
      this.logger.error(`Discussion job ${job?.id} failed: ${error?.message ?? job?.failedReason}`);
      const data = job?.data;
      if (!data?.id || job.name !== KNOWLEDGE_JOB_NAMES.process.discussion) return;

      await this.clsService.run(async () => {
        this.clsService.set("companyId", data.companyId);
        this.clsService.set("userId", data.userId);
        this.clsService.set("isAutomatedJob", true);
        this.clsService.set("language", data.language ?? ContentLanguage.en);
        await this.discussionService.failProcessingRun({ id: data.id, runToken: data.runToken });
      });
    } catch (handlerError) {
      const message = handlerError instanceof Error ? handlerError.message : String(handlerError);
      this.logger.error(
        `[onFailed] marking discussion ${job?.data?.id} of job ${job?.id} failed did not complete: ${message}`,
      );
    }
  }

  @OnWorkerEvent("completed")
  onCompleted(job: Job<DiscussionJobData>) {
    this.logger.log(`Discussion job ${job.id} completed`);
  }
}
