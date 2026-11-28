import type { DynamicModule, ForwardReference, Type } from "@nestjs/common";

export type KnowledgeRouteKind = "create" | "readOne" | "list" | "update" | "delete";

export interface KnowledgeControllerDecorators {
  controller?: ClassDecorator[];
  routes?: Partial<Record<KnowledgeRouteKind, MethodDecorator[]>>;
}

export type KnowledgeControllerKey =
  | "article"
  | "discussion"
  | "discussionReply"
  | "document"
  | "content"
  | "cluster"
  | "communityOfExpertise"
  | "taxonomy"
  | "expertiseSkill"
  | "accessRequest"
  | "translations";

export interface KnowledgeModuleConfig {
  decorators?: Partial<Record<KnowledgeControllerKey, KnowledgeControllerDecorators>>;
  imports?: Array<Type<unknown> | DynamicModule | ForwardReference>;
}
