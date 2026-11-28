import { AuditModule } from "@carlonicora/nestjs-neo4jsonapi";
import { DynamicModule, Module, Type } from "@nestjs/common";
import type {
  KnowledgeControllerDecorators,
  KnowledgeControllerKey,
  KnowledgeModuleConfig,
  KnowledgeRouteKind,
} from "./config/knowledge.config";
import { ArticleModule } from "./content/article/article.module";
import { ARTICLE_ROUTE_KINDS, buildArticleController } from "./content/article/controllers/article.controller";
import { ContentExtensionModule } from "./content/content-extension/content-extension.module";
import {
  buildContentExtensionController,
  CONTENT_EXTENSION_ROUTE_KINDS,
} from "./content/content-extension/controllers/content-extension.controller";
import {
  buildDiscussionReplyController,
  DISCUSSION_REPLY_ROUTE_KINDS,
} from "./content/discussion-reply/controllers/discussion-reply.controller";
import { DiscussionReplyModule } from "./content/discussion-reply/discussion-reply.module";
import {
  buildDiscussionController,
  DISCUSSION_ROUTE_KINDS,
} from "./content/discussion/controllers/discussion.controller";
import { DiscussionModule } from "./content/discussion/discussion.module";
import { buildDocumentController, DOCUMENT_ROUTE_KINDS } from "./content/document/controllers/document.controller";
import { DocumentModule } from "./content/document/document.module";
import { AccessRequestModule } from "./expertise/access-request/access-request.module";
import {
  ACCESS_REQUEST_ROUTE_KINDS,
  buildAccessRequestController,
} from "./expertise/access-request/controllers/access-request.controller";
import { ClusterModule } from "./expertise/cluster/cluster.module";
import { buildClusterController, CLUSTER_ROUTE_KINDS } from "./expertise/cluster/controllers/cluster.controller";
import { CommunityOfExpertiseModule } from "./expertise/community-of-expertise/community-of-expertise.module";
import {
  buildCommunityOfExpertiseController,
  COMMUNITY_OF_EXPERTISE_ROUTE_KINDS,
} from "./expertise/community-of-expertise/controllers/community-of-expertise.controller";
import { buildSkillController, SKILL_ROUTE_KINDS } from "./expertise/skill/controllers/skill.controller";
import { SkillModule } from "./expertise/skill/skill.module";
import { buildTaxonomyController, TAXONOMY_ROUTE_KINDS } from "./expertise/taxonomy/controllers/taxonomy.controller";
import { TaxonomyModule } from "./expertise/taxonomy/taxonomy.module";
import {
  buildExpertiseTranslationsController,
  EXPERTISE_TRANSLATIONS_ROUTE_KINDS,
} from "./expertise/translations/controllers/expertise-translations.controller";
import { TranslationsModule } from "./expertise/translations/translations.module";

interface KnowledgeControllerEntry {
  build: (decorators?: KnowledgeControllerDecorators) => Type<unknown>;
  kinds: Record<string, KnowledgeRouteKind>;
}

/** The eleven controllers, in the order their modules load. */
const CONTROLLERS: Record<KnowledgeControllerKey, KnowledgeControllerEntry> = {
  discussionReply: { build: buildDiscussionReplyController, kinds: DISCUSSION_REPLY_ROUTE_KINDS },
  discussion: { build: buildDiscussionController, kinds: DISCUSSION_ROUTE_KINDS },
  article: { build: buildArticleController, kinds: ARTICLE_ROUTE_KINDS },
  document: { build: buildDocumentController, kinds: DOCUMENT_ROUTE_KINDS },
  content: { build: buildContentExtensionController, kinds: CONTENT_EXTENSION_ROUTE_KINDS },
  expertiseSkill: { build: buildSkillController, kinds: SKILL_ROUTE_KINDS },
  taxonomy: { build: buildTaxonomyController, kinds: TAXONOMY_ROUTE_KINDS },
  communityOfExpertise: { build: buildCommunityOfExpertiseController, kinds: COMMUNITY_OF_EXPERTISE_ROUTE_KINDS },
  cluster: { build: buildClusterController, kinds: CLUSTER_ROUTE_KINDS },
  accessRequest: { build: buildAccessRequestController, kinds: ACCESS_REQUEST_ROUTE_KINDS },
  translations: { build: buildExpertiseTranslationsController, kinds: EXPERTISE_TRANSLATIONS_ROUTE_KINDS },
};

const MODULES = [
  DiscussionReplyModule,
  DiscussionModule,
  ArticleModule,
  DocumentModule,
  ContentExtensionModule,
  SkillModule,
  TaxonomyModule,
  CommunityOfExpertiseModule,
  ClusterModule,
  AccessRequestModule,
  TranslationsModule,
];

function validateDecorators(decorators: KnowledgeModuleConfig["decorators"] = {}): void {
  for (const [key, value] of Object.entries(decorators)) {
    if (!Object.prototype.hasOwnProperty.call(CONTROLLERS, key))
      throw new Error(`nja-knowledge: unknown controller key "${key}"`);
    const entry = CONTROLLERS[key as KnowledgeControllerKey];
    const kinds = new Set(Object.values(entry.kinds));
    for (const kind of Object.keys(value?.routes ?? {}))
      if (!kinds.has(kind as KnowledgeRouteKind))
        throw new Error(`nja-knowledge: controller "${key}" has no "${kind}" route`);
  }
}

/**
 * Knowledge content and expertise. Controller classes are built here, in `forRoot`, with the
 * app's decorators; the entity modules provide the services they inject.
 */
@Module({})
export class KnowledgeModule {
  static forRoot(config: KnowledgeModuleConfig = {}): DynamicModule {
    validateDecorators(config.decorators);

    return {
      module: KnowledgeModule,
      global: true,
      imports: [AuditModule, ...MODULES, ...(config.imports ?? [])],
      controllers: (Object.keys(CONTROLLERS) as KnowledgeControllerKey[]).map((key) =>
        CONTROLLERS[key].build(config.decorators?.[key]),
      ),
      exports: MODULES,
    };
  }
}
