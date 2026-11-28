# @carlonicora/nja-knowledge

Content and expertise for apps built on `@carlonicora/nestjs-neo4jsonapi` and `@carlonicora/nextjs-jsonapi`. Content is Articles, Discussions with their replies, and Documents. Expertise is Clusters, Communities of Expertise, Taxonomies, Skills, access requests and the access rules that decide who reads what. The package carries the publishing workflow (draft in a community, proposed, knowledge), the translations, the AI summaries and the screens. The app wires it: a feature id, page urls, guards if it wants them, extra tabs, and three client hooks. It writes no knowledge code.

## 1. What the package is

### Requirements

| Requirement | Version or note |
|---|---|
| `@carlonicora/nestjs-neo4jsonapi` | 8.36.0 or later |
| `@carlonicora/nextjs-jsonapi` | 6.46.0 or later |
| A worker process | the API started in worker mode. The article, discussion and document processors and the chunk pipeline that feeds the AI summaries run only there |
| Redis, Neo4j and S3 | Redis holds the queues, S3 the uploaded documents and the community images. The libraries already need all three |

### Peer packages

The package has no `dependencies`. Every peer is optional: an app installs the peers of the half it uses, so the API image gets no React and the web image gets no NestJS.

<!-- options: peers -->

| Package | Range | Half |
|---|---|---|
| `@carlonicora/nestjs-neo4jsonapi` | `^8.36.0` | API |
| `@carlonicora/nextjs-jsonapi` | `^6.46.0` | Web |
| `@hookform/resolvers` | `^7.0.6` | Web |
| `@nestjs/bullmq` | `^12.0.2` | API |
| `@nestjs/common` | `^12.0.1` | API |
| `@nestjs/core` | `^12.0.1` | API |
| `@tanstack/react-table` | `>=8.0.0` | Web |
| `bullmq` | `^6.7.6` | API |
| `class-transformer` | `^0.5.1` | API |
| `class-validator` | `^0.15.1` | API |
| `date-fns` | `^4.4.0` | Web |
| `fastify` | `^5.12.8` | API |
| `lucide-react` | `^1.73.0` | Web |
| `mammoth` | `^1.13.0` | Web |
| `nestjs-cls` | `^7.0.2` | API |
| `next` | `>=16.4.0` | Web |
| `next-intl` | `>=4.0.0` | Web |
| `pdfjs-dist` | `^6.5.438` | Web |
| `react` | `>=19.3.0` | Web |
| `react-dom` | `>=19.3.0` | Web |
| `react-hook-form` | `>=7.0.0` | Web |
| `reflect-metadata` | `^0.2.2` | API |
| `rxjs` | `^7.8.2` | API |
| `turndown` | `^7.2.5` | Web |
| `uuid` | `^14.0.3` | Web |
| `zod` | `^4.4.3` | Both |

`zod` is used by both halves: it validates the graph-creation event both receive. `turndown`, `pdfjs-dist` and `mammoth` read uploaded documents in the browser.

### Entry points

| Import | Holds | Safe in server code |
|---|---|---|
| `@carlonicora/nja-knowledge/api` | `KnowledgeModule`, the configuration types, metas, entities, descriptors, DTOs, services, repositories, modules, `AccessCypher`, `isAdministratorRoles`, `userCanInCompany`, `CONTENT_ACCESS_PREDICATES`, `mergeTranslations`, `preserveTranslations`, `TranslationPatchDTO`, the shared values | API only |
| `@carlonicora/nja-knowledge/web/core` | models, interfaces, services, fields, the nine module factories, `KnowledgeModuleOptions`, the translation resolvers, the JSON attribute helpers, the shared values | Yes, also in the bootstrapper |
| `@carlonicora/nja-knowledge/web` | screens, providers, containers, editors, multi-selectors, `TranslationsTab`, `useContentLanguage`, `configureKnowledgeUi`, `getKnowledgeUiConfig` | No, it is a `"use client"` bundle |
| `@carlonicora/nja-knowledge/seed` | `knowledgeModuleSeedQueries`, `KNOWLEDGE_MODULE_SEED_QUERY`, `KNOWLEDGE_MODULE_IDS`. It imports nothing from the libraries, so a migration file can load it | API side |
| `@carlonicora/nja-knowledge/messages/*` | the web message files `ar.json`, `en.json`, `es.json`, `fr.json`, `pt.json` and `ru.json` | Raw JSON |

The shared values (`KNOWLEDGE_MODULE_IDS`, `KNOWLEDGE_CHUNK_QUEUE_ID`, `KNOWLEDGE_QUEUE_IDS`, `KNOWLEDGE_JOB_NAMES`, `KNOWLEDGE_CONTENT_TYPES`, `KNOWLEDGE_S3_FOLDERS`, `ContentLanguage`, `ContentStatus`, `SkillLevel`, `RoleInCommunity`, `isAdminRole`, `AiStatusSchema`, `GraphCreationEventSchema` and the graph-creation event helpers) are exported from both `/api` and `/web/core`.

## 2. Adding it to the repository

### The submodule

```sh
git submodule add -b master https://github.com/carlonicora/nja-knowledge packages/nja-knowledge
```

The workspace already globs `packages/*`.

The package declares its development copies of the two libraries as version ranges, so it also builds on its own in its repository. Inside the monorepo those ranges link to the library submodules only when `pnpm-workspace.yaml` sets `linkWorkspacePackages: true` (pnpm 11 and later ignore `link-workspace-packages` in `.npmrc`). Without it pnpm installs a second copy of each library from npm, and the model registry and the module registry stop working.

### The dependency in each app

Add the package to `dependencies` of the API app and of the web app:

```json
{
  "dependencies": {
    "@carlonicora/nja-knowledge": "workspace:*"
  }
}
```

Then add every peer of that half from the table above that the app does not already declare, and run `pnpm install`. With `workspace:*` the app and the package resolve the same copy of each library.

### Files that list the libraries by name

| File | What to add |
|---|---|
| `.gitmodules` | written by `git submodule add` |
| `pnpm-workspace.yaml` | `linkWorkspacePackages: true` (see The submodule), and the package in the comment that names the published submodules |
| `turbo.json` | `@carlonicora/nja-knowledge#build` in the web app's build task, and an API build task that depends on it and on the API library's build: the RBAC generator reads the package's compiled API |
| The dependency drift check script | read the package's manifest, check the API app and the web app against its peers, and add the package to the production pin check |
| `Dockerfile` | copy and build `packages/nja-knowledge` wherever the stages copy and build the two libraries. The production stage removes it from the workspace and installs it from npm, like them |
| CI workflows that remove the submodules from the workspace so published versions install | add the package to the same `sed` edit |
| The library update check workflow and the dependency update scripts | a third entry, the same shape as the two libraries' |
| The API app's dev scripts | the restart watch on `../../packages/nja-knowledge/dist/api`, next to the API library's `dist` |
| The API app's `generate:rbac-paths` script | a second `--dir` (see Permissions and the RBAC map) |
| The web app's stylesheet | the two `@source` lines in Styles (section 4) |
| The web app's translation check | the package's `messages` folder as a fallback messages folder, and its `src/web` as a scanned source folder |
| The web app's `i18n/request.ts` | the package's messages between the library's and the app's (see Texts) |

### The production version pin

Run `pnpm sync:versions`. It writes every publishable workspace package an app depends on, at its `package.json` version, into `versions.production.json`. That version must be on npm before a production image is built.

## 3. Wiring the API

### Import KnowledgeModule.forRoot

Import `KnowledgeModule.forRoot` once, in the module that collects the app's feature modules. Put it before a module that re-registers a type the package also registers (an extended user module, which re-registers `User`): the descriptor registry keeps the last registration of `User` and the first of every other type.

<!-- example: examples/api/knowledge.module.ts -->
```ts
import { ModuleACL } from "@carlonicora/nestjs-neo4jsonapi";
import { KNOWLEDGE_MODULE_IDS, KnowledgeModule } from "@carlonicora/nja-knowledge/api";
import { Module } from "@nestjs/common";

@Module({
  imports: [
    KnowledgeModule.forRoot({
      decorators: {
        article: { controller: [ModuleACL({ module: KNOWLEDGE_MODULE_IDS.Article })] },
      },
    }),
  ],
})
export class FeaturesModule {}
```

`forRoot` builds the eleven controllers when it is called, applies the app's decorators to them, and declares them on `KnowledgeModule`. It imports the eleven entity modules, which register their models and graph descriptors in their own `onModuleInit`, and the library's `AuditModule`. It is global and exports the eleven modules, so every service is injectable anywhere in the app.

### Configuration options

<!-- options: apiModule -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `decorators` | `Partial<Record<KnowledgeControllerKey, KnowledgeControllerDecorators>>` | none | guards and decorators the app attaches, by controller (see Guards and decorators) |
| `imports` | `Array<Type<unknown> \| DynamicModule \| ForwardReference>` | `[]` | modules the attached guards need. Passing `imports` with no `decorators` is allowed |

### Guards and decorators

<!-- options: apiDecorators -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `controller` | `ClassDecorator[]` | `[]` | applied to the controller class, so to all its routes |
| `routes` | `Partial<Record<KnowledgeRouteKind, MethodDecorator[]>>` | `{}` | applied to every route of that kind (`create`, `readOne`, `list`, `update`, `delete`; see Routes) |

Every route already carries the library decorators it needs (`JwtAuthGuard` on the class; `@CacheInvalidate`, `@Audit`, `@ValidateId`, `@HttpCode` where they apply). The app's decorators are added after them.

The controller keys are named after each entity meta's node name:

| Key | Controller |
|---|---|
| `article` | articles |
| `discussion` | discussions |
| `discussionReply` | discussion replies |
| `document` | documents |
| `content` | the content view: the feed and the contents of a taxonomy |
| `cluster` | clusters |
| `communityOfExpertise` | communities of expertise |
| `taxonomy` | taxonomies |
| `expertiseSkill` | skills |
| `accessRequest` | access requests |
| `translations` | the cluster and community-of-expertise translations routes |

The route kind of a route:

- `GET` of the entity's own list is `list`; `GET …/:id` of one record is `readOne`; `POST` of the entity's own endpoint is `create`; `PUT` or `PATCH` of one record is `update`; `DELETE` of one record is `delete`.
- Every other write (propose, approve, reject, translations, adding or removing taxonomies, editors, members, managers, access requests, proficiency, generating an article from a discussion) is `update`.
- Every other `GET` that returns a list (`users/:userId/…`, `<parent>/:id/<entity>`, `directory`, `contents/feed`, `taxonomies/:taxonomyId/contents`) is `list`.
- Every other single-record `GET` is `readOne`.

An unknown controller key stops the boot with `nja-knowledge: unknown controller key "<key>"`. A route kind the controller has no route of stops it with `nja-knowledge: controller "<key>" has no "<kind>" route`: `accessRequest` has `list` only, `translations` has `update` only, and `content` has `list` only.

**Warning.** An app that starts the library with the permission gate on (`permissions: { enforce: true }`) must pass `ModuleACL({ module: … })` in `controller` for each controller that writes, with the module id from `KNOWLEDGE_MODULE_IDS`. The boot audit refuses to start when a session-guarded write route has no section.

### Routes

| Controller key | Route | Route kind |
|---|---|---|
| `article` | `GET articles` | list |
| `article` | `GET articles/:articleId` | readOne |
| `article` | `POST articles` | create |
| `article` | `PUT articles/:articleId` | update |
| `article` | `DELETE articles/:articleId` | delete |
| `article` | `GET communities-of-expertise/:communityOfExpertiseId/articles` | list |
| `article` | `GET taxonomies/:taxonomyId/articles` | list |
| `article` | `GET users/:userId/edited-articles` | list |
| `article` | `GET users/:userId/articles` | list |
| `article` | `POST articles/:articleId/propose` | update |
| `article` | `POST articles/:articleId/approve` | update |
| `article` | `POST articles/:articleId/reject` | update |
| `article` | `PATCH articles/:articleId/translations` | update |
| `article` | `POST articles/:articleId/taxonomies` | update |
| `article` | `DELETE articles/:articleId/taxonomies` | update |
| `article` | `POST articles/:articleId/taxonomies/:taxonomyId` | update |
| `article` | `DELETE articles/:articleId/taxonomies/:taxonomyId` | update |
| `article` | `POST articles/:articleId/users` | update |
| `article` | `DELETE articles/:articleId/users` | update |
| `article` | `POST articles/:articleId/users/:editorId` | update |
| `article` | `DELETE articles/:articleId/users/:editorId` | update |
| `discussion` | `GET discussions` | list |
| `discussion` | `GET discussions/:discussionId` | readOne |
| `discussion` | `POST discussions` | create |
| `discussion` | `PUT discussions/:discussionId` | update |
| `discussion` | `DELETE discussions/:discussionId` | delete |
| `discussion` | `GET communities-of-expertise/:communityOfExpertiseId/discussions` | list |
| `discussion` | `GET taxonomies/:taxonomyId/discussions` | list |
| `discussion` | `GET articles/:articleId/discussions` | list |
| `discussion` | `GET users/:userId/discussions` | list |
| `discussion` | `POST discussions/:discussionId/propose` | update |
| `discussion` | `POST discussions/:discussionId/approve` | update |
| `discussion` | `POST discussions/:discussionId/reject` | update |
| `discussion` | `PATCH discussions/:discussionId/translations` | update |
| `discussion` | `PATCH discussions/:discussionId/replies/:replyId/approve` | update |
| `discussion` | `POST discussions/:discussionId/articles` | update |
| `discussion` | `POST discussions/:discussionId/taxonomies` | update |
| `discussion` | `DELETE discussions/:discussionId/taxonomies` | update |
| `discussion` | `POST discussions/:discussionId/taxonomies/:taxonomyId` | update |
| `discussion` | `DELETE discussions/:discussionId/taxonomies/:taxonomyId` | update |
| `discussionReply` | `GET discussion-replies` | list |
| `discussionReply` | `GET discussion-replies/:discussionReplyId` | readOne |
| `discussionReply` | `POST discussion-replies` | create |
| `discussionReply` | `PUT discussion-replies/:discussionReplyId` | update |
| `discussionReply` | `DELETE discussion-replies/:discussionReplyId` | delete |
| `discussionReply` | `GET discussions/:discussionId/discussion-replies` | list |
| `document` | `GET documents` | list |
| `document` | `GET documents/:documentId` | readOne |
| `document` | `POST documents` | create |
| `document` | `PUT documents/:documentId` | update |
| `document` | `DELETE documents/:documentId` | delete |
| `document` | `GET communities-of-expertise/:communityOfExpertiseId/documents` | list |
| `document` | `GET taxonomies/:taxonomyId/documents` | list |
| `document` | `GET users/:userId/edited-documents` | list |
| `document` | `GET users/:userId/documents` | list |
| `document` | `POST documents/:documentId/propose` | update |
| `document` | `POST documents/:documentId/approve` | update |
| `document` | `POST documents/:documentId/reject` | update |
| `document` | `PATCH documents/:documentId/translations` | update |
| `document` | `POST documents/:documentId/taxonomies` | update |
| `document` | `DELETE documents/:documentId/taxonomies` | update |
| `document` | `POST documents/:documentId/taxonomies/:taxonomyId` | update |
| `document` | `DELETE documents/:documentId/taxonomies/:taxonomyId` | update |
| `document` | `POST documents/:documentId/users` | update |
| `document` | `DELETE documents/:documentId/users` | update |
| `document` | `POST documents/:documentId/users/:editorId` | update |
| `document` | `DELETE documents/:documentId/users/:editorId` | update |
| `content` | `GET contents/feed` | list |
| `content` | `GET taxonomies/:taxonomyId/contents` | list |
| `cluster` | `GET clusters` | list |
| `cluster` | `GET clusters/directory` | list |
| `cluster` | `GET clusters/:clusterId` | readOne |
| `cluster` | `POST clusters` | create |
| `cluster` | `PUT clusters/:clusterId` | update |
| `cluster` | `DELETE clusters/:clusterId` | delete |
| `cluster` | `GET clusters/:clusterId/clusters` | list |
| `cluster` | `GET users/:userId/clusters` | list |
| `cluster` | `GET users/:userId/managed-clusters` | list |
| `cluster` | `GET users/:userId/requested-clusters` | list |
| `cluster` | `POST clusters/:clusterId/access-requests` | update |
| `cluster` | `DELETE clusters/:clusterId/access-requests/:userId` | update |
| `cluster` | `POST clusters/:clusterId/members/:userId` | update |
| `cluster` | `DELETE clusters/:clusterId/members/:userId` | update |
| `cluster` | `POST clusters/:clusterId/managers/:userId` | update |
| `cluster` | `DELETE clusters/:clusterId/managers/:userId` | update |
| `communityOfExpertise` | `GET communities-of-expertise` | list |
| `communityOfExpertise` | `GET communities-of-expertise/directory` | list |
| `communityOfExpertise` | `GET communities-of-expertise/:communityOfExpertiseId` | readOne |
| `communityOfExpertise` | `POST communities-of-expertise` | create |
| `communityOfExpertise` | `PUT communities-of-expertise/:communityOfExpertiseId` | update |
| `communityOfExpertise` | `DELETE communities-of-expertise/:communityOfExpertiseId` | delete |
| `communityOfExpertise` | `GET clusters/:clusterId/communities-of-expertise` | list |
| `communityOfExpertise` | `GET communities-of-expertise/:communityOfExpertiseId/communities-of-expertise` | list |
| `communityOfExpertise` | `GET users/:userId/communities-of-expertise` | list |
| `communityOfExpertise` | `POST communities-of-expertise/:communityOfExpertiseId/access-requests` | update |
| `communityOfExpertise` | `DELETE communities-of-expertise/:communityOfExpertiseId/access-requests/:userId` | update |
| `communityOfExpertise` | `POST communities-of-expertise/:communityOfExpertiseId/members/:userId` | update |
| `communityOfExpertise` | `DELETE communities-of-expertise/:communityOfExpertiseId/members/:userId` | update |
| `communityOfExpertise` | `PATCH communities-of-expertise/:communityOfExpertiseId/members/:userId/role` | update |
| `communityOfExpertise` | `POST communities-of-expertise/:communityOfExpertiseId/managers/:userId` | update |
| `communityOfExpertise` | `DELETE communities-of-expertise/:communityOfExpertiseId/managers/:userId` | update |
| `taxonomy` | `GET taxonomies` | list |
| `taxonomy` | `GET taxonomies/:taxonomyId` | readOne |
| `taxonomy` | `POST taxonomies` | create |
| `taxonomy` | `PUT taxonomies/:taxonomyId` | update |
| `taxonomy` | `DELETE taxonomies/:taxonomyId` | delete |
| `taxonomy` | `GET taxonomies/:taxonomyId/taxonomies` | list |
| `taxonomy` | `GET communities-of-expertise/:communityOfExpertiseId/taxonomies` | list |
| `taxonomy` | `PATCH taxonomies/:taxonomyId/translations` | update |
| `expertiseSkill` | `GET expertise-skills` | list |
| `expertiseSkill` | `GET expertise-skills/:skillId` | readOne |
| `expertiseSkill` | `POST expertise-skills` | create |
| `expertiseSkill` | `PUT expertise-skills/:skillId` | update |
| `expertiseSkill` | `DELETE expertise-skills/:skillId` | delete |
| `expertiseSkill` | `GET taxonomies/:taxonomyId/expertise-skills` | list |
| `expertiseSkill` | `GET users/:userId/expertise-skills` | list |
| `expertiseSkill` | `POST expertise-skills/:skillId/taxonomies` | update |
| `expertiseSkill` | `DELETE expertise-skills/:skillId/taxonomies` | update |
| `expertiseSkill` | `POST expertise-skills/:skillId/taxonomies/:taxonomyId` | update |
| `expertiseSkill` | `DELETE expertise-skills/:skillId/taxonomies/:taxonomyId` | update |
| `expertiseSkill` | `POST expertise-skills/:skillId/users` | update |
| `expertiseSkill` | `DELETE expertise-skills/:skillId/users` | update |
| `expertiseSkill` | `POST expertise-skills/:skillId/users/:userId` | update |
| `expertiseSkill` | `DELETE expertise-skills/:skillId/users/:userId` | update |
| `expertiseSkill` | `PATCH expertise-skills/:skillId/users/:userId/proficiency` | update |
| `expertiseSkill` | `PATCH expertise-skills/:skillId/translations` | update |
| `accessRequest` | `GET access-requests` | list |
| `translations` | `PATCH clusters/:clusterId/translations` | update |
| `translations` | `PATCH communities-of-expertise/:communityOfExpertiseId/translations` | update |

### The queues, the jobs and the content types

The library's chunk pipeline sends a chunk to the queue named after its label in lower case, and runs the job named in `config.jobNames.process[label]`. So the content queues are named `article`, `discussion` and `document`, and the app's configuration must list them. The package exports the names; the app spreads them into its config factory, and passes the access rules to `bootstrap({ contentExtension })`:

<!-- example: examples/api/knowledge.config.ts -->
```ts
import { baseConfig, type ContentExtensionConfig } from "@carlonicora/nestjs-neo4jsonapi";
import {
  CONTENT_ACCESS_PREDICATES,
  KNOWLEDGE_CHUNK_QUEUE_ID,
  KNOWLEDGE_CONTENT_TYPES,
  KNOWLEDGE_JOB_NAMES,
  KNOWLEDGE_QUEUE_IDS,
} from "@carlonicora/nja-knowledge/api";

// The app's config factory: the chunk queue, the three content queues, their jobs and the content labels.
export default () => ({
  ...baseConfig,
  chunkQueues: { queueIds: [KNOWLEDGE_CHUNK_QUEUE_ID, ...Object.values(KNOWLEDGE_QUEUE_IDS)] },
  contentTypes: { types: [...KNOWLEDGE_CONTENT_TYPES] },
  jobNames: { process: { ...KNOWLEDGE_JOB_NAMES.process }, notifications: {} },
});

// Passed to bootstrap({ contentExtension }) in main.ts: the access rules of the library's /contents reads.
export const contentExtension: ContentExtensionConfig = {
  additionalRelationships: [],
  accessPredicates: CONTENT_ACCESS_PREDICATES,
};
```

| Constant | Value |
|---|---|
| `KNOWLEDGE_CHUNK_QUEUE_ID` | `chunk`, the queue the services push chunk jobs onto |
| `KNOWLEDGE_QUEUE_IDS` | `{ DOCUMENT: "document", ARTICLE: "article", DISCUSSION: "discussion" }` |
| `KNOWLEDGE_JOB_NAMES.process` | `{ chunk: "process_chunk", document: "process_document", article: "process_article", discussion: "process_discussion" }` |
| `KNOWLEDGE_CONTENT_TYPES` | `["Article", "Discussion", "Document", "DiscussionReply"]`, the labels the library's `/contents` reads return |
| `CONTENT_ACCESS_PREDICATES` | the access rule of each content label, applied to the library's `/contents` reads. Without it every content of the company is returned to every user |

An app that already has a chunk queue and job of its own with these names lists them once.

### S3 folders

| Constant | Folder | Holds |
|---|---|---|
| `KNOWLEDGE_S3_FOLDERS.documents` | `documents` | uploaded documents. List it as a private company folder in the app's S3 key policy |
| `KNOWLEDGE_S3_FOLDERS.communitiesOfExpertise` | `communities-of-expertise` | community images, read through public links |

### Module ids, seed migration and permissions

| Module | Id | Constant |
|---|---|---|
| Cluster | `678cdb6d-1b1d-4ef3-afc4-a347894cd1ed` | `KNOWLEDGE_MODULE_IDS.Cluster` |
| Community of Expertise | `e76477e3-2867-4fd3-a4ee-e627008bda74` | `KNOWLEDGE_MODULE_IDS.CommunityOfExpertise` |
| Taxonomy | `580ecdce-36ea-42ac-9528-1851c35240e9` | `KNOWLEDGE_MODULE_IDS.Taxonomy` |
| Skill | `23d582a6-f124-4aed-bb25-a38d6ef69481` | `KNOWLEDGE_MODULE_IDS.ExpertiseSkill` |
| Document | `f8db20d2-aa60-440f-9370-f4b9e79694fc` | `KNOWLEDGE_MODULE_IDS.Document` |
| Article | `ef652356-4c38-4f69-ae9a-d3e7474e3e26` | `KNOWLEDGE_MODULE_IDS.Article` |
| Discussion | `7c61e8b5-f29b-4776-8156-5284ef19ee78` | `KNOWLEDGE_MODULE_IDS.Discussion` |
| Discussion Reply | `bdf6a775-c8c9-4836-a24e-1b20412a175e` | `KNOWLEDGE_MODULE_IDS.DiscussionReply` |

Access requests have no module of their own: they use the Cluster module. Record the eight ids in the app's own module-id list, the enum or constant its permission file uses.

Save this as a new file in the app's `neo4j.migrations` folder (`<yyyymmdd>_<nnn>.ts`). It merges the eight Module nodes with full permissions and links them to the Feature id passed (`IN_FEATURE`). A second run changes nothing; a changed name or permission set is repaired. A Feature id with no Feature node creates the modules without the link. The Global cluster each company needs is created on first use.

<!-- example: examples/api/knowledge.migration.ts -->
```ts
import type { MigrationInterface } from "@carlonicora/nestjs-neo4jsonapi";
import { knowledgeModuleSeedQueries } from "@carlonicora/nja-knowledge/seed";
import { CORE_FEATURE_ID } from "src/config/feature.ids";

export const migration: MigrationInterface[] = knowledgeModuleSeedQueries({ featureId: CORE_FEATURE_ID });
```

### Permissions and the RBAC map

Grants stay in the app's permission file: add the grants for the eight module ids for each role.

The library's RBAC path generator walks the compiled descriptors of the folders it is given, as one graph. An app whose own entities link to knowledge entities passes its own folder first and the package's compiled API second:

```sh
node ../../packages/nestjs-neo4jsonapi/dist/tools/generate-rbac-paths/index.js \
  --dir dist/features \
  --dir ../../packages/nja-knowledge/dist/api \
  --output src/features/rbac/module-relationships.map.ts
```

Build the package before running it: a folder that does not exist stops the generator with an error naming it.

### What the package writes to the graph

| Written | From → to |
|---|---|
| `Cluster`, `CommunityOfExpertise`, `Taxonomy`, `ExpertiseSkill`, `Document`, `Article`, `Discussion`, `DiscussionReply` labels | |
| `BELONGS_TO` | node → Company (written by the library, company scoping) |
| `INSIDE` | Cluster → parent Cluster |
| `PART_OF` | User → Cluster (member); CommunityOfExpertise → Cluster |
| `MANAGES` | User → Cluster, User → CommunityOfExpertise |
| `REQUESTED_ACCESS_TO` | User → Cluster, User → CommunityOfExpertise |
| `SUBSET_OF` | CommunityOfExpertise → parent CommunityOfExpertise |
| `HAS_EXPERTISE` | User → CommunityOfExpertise (member, with its role) |
| `CHILD_OF` | Taxonomy → parent Taxonomy |
| `RELATES_TO` | Taxonomy → CommunityOfExpertise |
| `COMPOSED_BY` | ExpertiseSkill → Taxonomy |
| `HAS_SKILL` | User → ExpertiseSkill (with its proficiency) |
| `CONTAINED_IN` | Article, Discussion, Document → CommunityOfExpertise |
| `HAS_KNOWLEDGE` | Taxonomy → Article, Discussion, Document |
| `PUBLISHED` | User (author) → Article, Discussion, Document, DiscussionReply |
| `EDITED` | User → Article, Document |
| `IN_REPLY_TO` | DiscussionReply → Discussion |
| `GENERATES` | Discussion → Article |

An access request is not a node: it is read from `REQUESTED_ACCESS_TO`. The library's chunk pipeline adds its own chunk nodes under each Article, Discussion and Document. Code of the app that walks the graph by a fixed list of edge types (cascade deletes, clones, exports) needs these edges.

## 4. Wiring the web app

### Register the modules

<!-- example: examples/web/knowledge.modules.ts -->
```ts
import {
  AccessRequestModule,
  ArticleModule,
  ClusterModule,
  CommunityOfExpertiseModule,
  DiscussionModule,
  DiscussionReplyModule,
  DocumentModule,
  SkillModule,
  TaxonomyModule,
} from "@carlonicora/nja-knowledge/web/core";
import { FeatureIds } from "@/config/feature.ids";
import { moduleFactory } from "@/config/moduleFactory";

// Spread into the object your bootstrapper registers, under exactly these nine keys.
export const knowledgeModules = {
  AccessRequest: AccessRequestModule(moduleFactory, { pageUrl: "/access-requests" }),
  Cluster: ClusterModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/settings/clusters" }),
  CommunityOfExpertise: CommunityOfExpertiseModule(moduleFactory, {
    feature: FeatureIds.Core,
    pageUrl: "/communities-of-expertise",
  }),
  Taxonomy: TaxonomyModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/taxonomies" }),
  ExpertiseSkill: SkillModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/skills" }),
  Document: DocumentModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/documents" }),
  Article: ArticleModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/articles" }),
  Discussion: DiscussionModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/discussions" }),
  DiscussionReply: DiscussionReplyModule(moduleFactory, { feature: FeatureIds.Core, pageUrl: "/discussion-replies" }),
};
```

Write the nine entries into the object the app registers with `ModuleRegistry` and `DataClassRegistry`. The keys must be exactly `AccessRequest`, `Cluster`, `CommunityOfExpertise`, `Taxonomy`, `ExpertiseSkill`, `Document`, `Article`, `Discussion` and `DiscussionReply`: the package reads `Modules.<key>`. The bootstrapper runs the factories before any `configure…` call, so the options go to the factories.

Each factory takes the same options:

<!-- options: webModule -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `feature` | `string` | none | feature id the module belongs to. Without it the module has no feature |
| `pageUrl` | `string` | none | the module's page. Without it the package renders no link to that page, and its editors revalidate only what the library editor does without a page url |

### Styles

The components style themselves with Tailwind classes, and Tailwind only generates the classes it finds in the files it scans. Add the package to the app's stylesheet next to the library's `@source` lines. The package publishes `dist` only, so production scans the compiled files:

```css
/* workspace submodule, in development */
@source "../../../../packages/nja-knowledge/src/web/**/*.{ts,tsx}";
/* npm package, in production */
@source "../../node_modules/@carlonicora/nja-knowledge/dist/web/**/*.{js,mjs}";
```

The paths are relative to the stylesheet; these two fit `apps/web/src/app/globals.css`.

### Configure the client half

The package's screens read three things from the app: how to revalidate a path after a save, the current user's saved language, and the extra tabs of the Skill and Taxonomy screens. They are client code, so they are set with `configureKnowledgeUi`, from a client file the app's client providers import once. The configuration is kept on `globalThis` under `Symbol.for("nja-knowledge.ui")`; a second call replaces the first. A package screen, or `useContentLanguage`, rendered before the call throws `nja-knowledge: configureKnowledgeUi() was not called`.

<!-- example: examples/web/KnowledgeUiSetup.tsx -->
```tsx
"use client";

import { Modules } from "@carlonicora/nextjs-jsonapi/core";
import { configureKnowledgeUi } from "@carlonicora/nja-knowledge/web";
import { TrainingList } from "@/features/training/components/TrainingList";
import { useSavedLanguage } from "@/features/user/hooks/useSavedLanguage";
import { revalidatePaths } from "@/utils/revalidation";

configureKnowledgeUi({
  revalidatePaths,
  useUserLanguage: useSavedLanguage,
  tabs: {
    skill: (skill, t) => [
      { key: Modules.Training, label: t(`entities.trainings`, { count: 2 }), content: <TrainingList skill={skill} /> },
    ],
  },
});

export function KnowledgeUiSetup(): null {
  return null;
}
```

<!-- options: webUi -->

| Option | Type | Default | What it does |
|---|---|---|---|
| `revalidatePaths` | `(path: string) => Promise<void>` | required | the app's server action that revalidates a path. The editors pass it to the library editor, which builds the paths from the module's `pageUrl` |
| `useUserLanguage` | `() => string \| undefined` | required | a hook returning the current user's saved language. `useContentLanguage` uses it to choose which translation to show; when it returns nothing, the UI locale is used |
| `tabs` | `{ skill?: (skill: SkillInterface, t: KnowledgeTranslate) => KnowledgeTab[]; taxonomy?: (taxonomy: TaxonomyInterface, t: KnowledgeTranslate) => KnowledgeTab[] }` | none | extra tabs of the Skill and Taxonomy detail screens, inserted just before the Translations tab, in the order returned. `t` is the screen's own `useTranslations()`, so the function calls no hook. An empty array adds nothing |

A `KnowledgeTab` is `{ key, label, content }`: `key` is the tab's module (`Modules.X`), `label` its text, `content` what it renders.

### Texts

<!-- example: examples/web/i18n/request.ts -->
```ts
import { mergeMessages } from "@carlonicora/nextjs-jsonapi/core";
import libraryEn from "@carlonicora/nextjs-jsonapi/messages/en.json";
import knowledgeEn from "@carlonicora/nja-knowledge/messages/en.json";
import knowledgeFr from "@carlonicora/nja-knowledge/messages/fr.json";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

// Library first, then nja-knowledge, then the app: the app overrides any package text.
export const MESSAGES = {
  en: mergeMessages(mergeMessages(libraryEn, knowledgeEn), en),
  fr: mergeMessages(mergeMessages(libraryEn, knowledgeFr), fr),
};
```

The package ships the `features.content`, `features.translations`, `features.document`, `features.cluster`, `features.communityofexpertise`, `features.taxonomy`, `features.skill`, `features.accessrequest`, `features.article`, `features.discussion` and `features.discussionreply` blocks, in `ar`, `en`, `es`, `fr`, `pt` and `ru`. Merge them after the library's messages and before the app's, so the app overrides any of them. The API half has no texts and no email templates.

If the app has a translation check that resolves keys against messages and scans sources, add the package's messages folder as a fallback and its `src/web` (or `dist/web`) as a scanned folder.

| Key | Who provides it |
|---|---|
| `entities.clusters`, `entities.communityofexpertises`, `entities.taxonomies`, `entities.skills`, `entities.expertise-skills`, `entities.documents`, `entities.articles`, `entities.discussions`, `entities.discussionreplies` | the app |
| `common.languages` (one entry per content language), `common.access_requests` | the app |
| `generic.yes`, `generic.no`, `generic.loading`, `generic.empty_list`, `generic.cancel` | the app |
| `ui.buttons.add` | the app |
| `entities.<module name>` of each extra tab's module | the app |

Labels use the ICU plural form `{count, plural, =1 {…} other {…}}`.

### Mount the screens

Each page keeps what is the app's own (the permission check, the cached read, the metadata, the loading file) and renders the package's screen:

<!-- example: examples/web/ArticlesPage.tsx -->
```tsx
import { ArticleListScreen } from "@carlonicora/nja-knowledge/web";

export default function ArticlesPage() {
  return <ArticleListScreen />;
}
```

| Screen | Props | Renders |
|---|---|---|
| `ArticleListScreen`, `DiscussionListScreen`, `DiscussionReplyListScreen`, `DocumentListScreen`, `SkillListScreen`, `TaxonomyListScreen`, `CommunityOfExpertiseListScreen` | none | the entity's provider around its list container |
| `ArticleDetailScreen`, `DiscussionDetailScreen`, `DiscussionReplyDetailScreen`, `DocumentDetailScreen`, `SkillDetailScreen`, `TaxonomyDetailScreen`, `CommunityOfExpertiseDetailScreen` | `dehydratedArticle`, `dehydratedDiscussion`, `dehydratedDiscussionReply`, `dehydratedDocument`, `dehydratedSkill`, `dehydratedTaxonomy`, `dehydratedCommunityOfExpertise`: the record the page read, dehydrated | the entity's provider, holding the record, around its container |
| `AccessRequestListScreen` | none | the pending access requests the user can decide |

Clusters have no screen: they usually sit inside the app's settings. Compose `ClusterListContainer`, and `<ClusterProvider dehydratedCluster={…}><ClusterContainer /></ClusterProvider>` for one cluster, inside the app's own settings container. A container that reads the provider's shared context must sit inside `ClusterProvider`.

Navigation stays the app's: sidebars, creation menus and settings rails import the package's editors (`ArticleEditor`, `DiscussionEditor`, `DocumentEditor`, `ClusterEditor`, `CommunityOfExpertiseEditor`, `TaxonomyEditor`, `SkillEditor` and the others) and read each module's icon from `Modules.X.icon`. The multi-selectors (`ArticleMultiSelector`, `DocumentMultiSelector`, `TaxonomyMultiSelector`, `SkillMultiSelector` and the others) are for the app's own editors that link to knowledge records.

### What the web entries export

`@carlonicora/nja-knowledge/web/core`:

- every model, interface, service and fields file of the nine entities
- the module factories `AccessRequestModule`, `ClusterModule`, `CommunityOfExpertiseModule`, `TaxonomyModule`, `SkillModule`, `DocumentModule`, `ArticleModule`, `DiscussionModule`, `DiscussionReplyModule`, and `KnowledgeModuleOptions`
- the translation resolvers and the JSON attribute helpers
- the shared values

`@carlonicora/nja-knowledge/web`:

- the screens listed under Mount the screens
- every provider, list container, container, editor and multi-selector, `ClusterListContainer`, `ClusterProvider`, `ClusterContainer`, `AccessRequestListContainer`
- `TranslationsTab`, `useContentLanguage`
- `configureKnowledgeUi`, `getKnowledgeUiConfig`, and the types `KnowledgeUiConfig`, `KnowledgeTab`, `KnowledgeTranslate`

## 5. Releasing

1. Commit in `packages/nja-knowledge` with a conventional-commit message and push to `master` of `carlonicora/nja-knowledge`.
2. The release workflow builds and publishes the next version to npm with semantic-release, and pushes the version bump commit.
3. In the app, pull the submodule to that commit, run `pnpm install` and `pnpm sync:versions`, and commit.

A change that needs a new library release ships the library first, then the package (raising its peer floor and its development copy), then the app.
