// Server-safe entry: models, interfaces, services, fields, module factories and shared values.
// Nothing here is a client component; screens, containers and hooks live in ./index.ts.

export type { KnowledgeModuleOptions } from "./config/knowledge.modules";

// Article
export { Article } from "./content/article/data/Article";
export * from "./content/article/data/ArticleInterface";
export { ArticleService } from "./content/article/data/ArticleService";
export { ArticleFields } from "./content/article/data/ArticleFields";
export { ArticleModule } from "./content/article/ArticleModule";

// Discussion
export { Discussion } from "./content/discussion/data/Discussion";
export * from "./content/discussion/data/DiscussionInterface";
export { DiscussionService } from "./content/discussion/data/DiscussionService";
export { DiscussionFields } from "./content/discussion/data/DiscussionFields";
export { DiscussionModule } from "./content/discussion/DiscussionModule";

// DiscussionReply
export { DiscussionReply } from "./content/discussion-reply/data/DiscussionReply";
export * from "./content/discussion-reply/data/DiscussionReplyInterface";
export { DiscussionReplyService } from "./content/discussion-reply/data/DiscussionReplyService";
export { DiscussionReplyFields } from "./content/discussion-reply/data/DiscussionReplyFields";
export { DiscussionReplyModule } from "./content/discussion-reply/DiscussionReplyModule";

// Document
export { Document } from "./content/document/data/Document";
export * from "./content/document/data/DocumentInterface";
export { DocumentService } from "./content/document/data/DocumentService";
export { DocumentFields } from "./content/document/data/DocumentFields";
export { DocumentModule } from "./content/document/DocumentModule";

// Cluster
export { Cluster } from "./expertise/cluster/data/Cluster";
export * from "./expertise/cluster/data/ClusterInterface";
export { ClusterService } from "./expertise/cluster/data/ClusterService";
export { ClusterFields } from "./expertise/cluster/data/ClusterFields";
export { ClusterModule } from "./expertise/cluster/ClusterModule";

// CommunityOfExpertise
export { CommunityOfExpertise } from "./expertise/community-of-expertise/data/CommunityOfExpertise";
export * from "./expertise/community-of-expertise/data/CommunityOfExpertiseInterface";
export { CommunityOfExpertiseService } from "./expertise/community-of-expertise/data/CommunityOfExpertiseService";
export { CommunityOfExpertiseFields } from "./expertise/community-of-expertise/data/CommunityOfExpertiseFields";
export { CommunityOfExpertiseModule } from "./expertise/community-of-expertise/CommunityOfExpertiseModule";

// Taxonomy
export { Taxonomy } from "./expertise/taxonomy/data/Taxonomy";
export * from "./expertise/taxonomy/data/TaxonomyInterface";
export { TaxonomyService } from "./expertise/taxonomy/data/TaxonomyService";
export { TaxonomyFields } from "./expertise/taxonomy/data/TaxonomyFields";
export { TaxonomyModule } from "./expertise/taxonomy/TaxonomyModule";

// Skill
export { Skill } from "./expertise/skill/data/Skill";
export * from "./expertise/skill/data/SkillInterface";
export { SkillService } from "./expertise/skill/data/SkillService";
export { SkillFields } from "./expertise/skill/data/SkillFields";
export { SkillModule } from "./expertise/skill/SkillModule";

// AccessRequest
export { AccessRequest } from "./expertise/access-request/data/AccessRequest";
export * from "./expertise/access-request/data/AccessRequestInterface";
export { AccessRequestService } from "./expertise/access-request/data/AccessRequestService";
export { AccessRequestModule } from "./expertise/access-request/AccessRequestModule";

export * from "./common/i18n/translationResolver";
export * from "./common/data/jsonAttribute";

export * from "../shared";
