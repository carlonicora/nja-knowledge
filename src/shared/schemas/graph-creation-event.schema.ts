import { z } from "zod";

/**
 * Schema for AI processing status in graph creation events.
 * Mirrors the framework `AiStatus` enum values used by the content processors.
 */
export const AiStatusSchema = z.enum(["pending", "in_progress", "summarising", "completed", "failed"]);

/**
 * Schema for graph creation types.
 * Represents the different types of content that can be created.
 */
export const GraphCreationTypeSchema = z.enum(["document", "article", "discussion"]);

/**
 * Schema for graph creation events.
 * Used for websocket events when creating documents, articles, or discussions.
 */
export const GraphCreationEventSchema = z.object({
  type: GraphCreationTypeSchema,
  id: z.string(),
  aiStatus: AiStatusSchema,
  completed: z.number().optional(),
  total: z.number().optional(),
});

// Type exports
export type AiStatus = z.infer<typeof AiStatusSchema>;
export type GraphCreationType = z.infer<typeof GraphCreationTypeSchema>;
export type GraphCreationEvent = z.infer<typeof GraphCreationEventSchema>;

/**
 * Parse and validate a graph creation event.
 * Throws ZodError if validation fails.
 */
export function parseGraphCreationEvent(data: unknown): GraphCreationEvent {
  return GraphCreationEventSchema.parse(data);
}

/**
 * Safely parse a graph creation event.
 * Returns a result object with success/error instead of throwing.
 */
export function safeParseGraphCreationEvent(data: unknown) {
  return GraphCreationEventSchema.safeParse(data);
}

/**
 * Type guard to check if a value is a valid GraphCreationEvent.
 */
export function isGraphCreationEvent(value: unknown): value is GraphCreationEvent {
  return GraphCreationEventSchema.safeParse(value).success;
}
