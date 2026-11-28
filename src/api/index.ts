export * from "../shared";

export { KnowledgeModule } from "./knowledge.module";
export type {
  KnowledgeControllerDecorators,
  KnowledgeControllerKey,
  KnowledgeModuleConfig,
  KnowledgeRouteKind,
} from "./config/knowledge.config";

// Content
export * from "./content/article/article.module";
export * from "./content/article/dtos/article.dto";
export * from "./content/article/dtos/article.post.dto";
export * from "./content/article/dtos/article.put.dto";
export * from "./content/article/dtos/article.relationship.dto";
// authorMeta, editorMeta: defined in more than one file, left out.
export { articleMeta } from "./content/article/entities/article.meta";
export * from "./content/article/entities/article";
export * from "./content/article/processors/article.processor";
export * from "./content/article/repositories/article.repository";
export * from "./content/article/services/article.service";
export * from "./content/content-extension/content-access-predicates";
export * from "./content/content-extension/content-extension.module";
export * from "./content/content-extension/repositories/content-extension.repository";
export * from "./content/content-extension/services/content-extension.service";
export * from "./content/discussion-reply/discussion-reply.module";
export * from "./content/discussion-reply/dtos/discussion-reply.dto";
// DiscussionReplyDiscussionMetaDTO, DiscussionReplyDiscussionRelationshipDTO: defined in more than one file, left out.
export {
  DiscussionReplyPostAttributesDTO,
  DiscussionReplyPostRelationshipsDTO,
  DiscussionReplyPostDataDTO,
  DiscussionReplyPostDTO,
} from "./content/discussion-reply/dtos/discussion-reply.post.dto";
// DiscussionReplyDiscussionMetaDTO, DiscussionReplyDiscussionRelationshipDTO: defined in more than one file, left out.
export {
  DiscussionReplyPutAttributesDTO,
  DiscussionReplyPutRelationshipsDTO,
  DiscussionReplyPutDataDTO,
  DiscussionReplyPutDTO,
} from "./content/discussion-reply/dtos/discussion-reply.put.dto";
export * from "./content/discussion-reply/entities/discussion-reply.meta";
export * from "./content/discussion-reply/entities/discussion-reply";
export * from "./content/discussion-reply/repositories/discussion-reply.repository";
export * from "./content/discussion-reply/services/discussion-reply.service";
export * from "./content/discussion/discussion.module";
export * from "./content/discussion/dtos/discussion.dto";
export * from "./content/discussion/dtos/discussion.post.dto";
export * from "./content/discussion/dtos/discussion.put.dto";
export * from "./content/discussion/dtos/discussion.relationship.dto";
export * from "./content/discussion/entities/discussion.meta";
export * from "./content/discussion/entities/discussion";
export * from "./content/discussion/processors/discussion.processor";
export * from "./content/discussion/repositories/discussion.repository";
export * from "./content/discussion/services/discussion.service";
export * from "./content/document/document.module";
export * from "./content/document/dtos/document.dto";
export * from "./content/document/dtos/document.post.dto";
export * from "./content/document/dtos/document.put.dto";
export * from "./content/document/dtos/document.relationship.dto";
// authorMeta, editorMeta: defined in more than one file, left out.
export { documentMeta } from "./content/document/entities/document.meta";
export * from "./content/document/entities/document";
export * from "./content/document/processors/document.processor";
export * from "./content/document/repositories/document.repository";
export * from "./content/document/services/document.service";

// Expertise
export * from "./expertise/access-request/access-request.module";
export * from "./expertise/access-request/entities/access-request.meta";
export * from "./expertise/access-request/entities/access-request";
export * from "./expertise/access-request/repositories/access-request.repository";
export * from "./expertise/access-request/repositories/access-request-target.repository";
export * from "./expertise/access-request/services/access-request.service";
export * from "./expertise/access/access.cypher";
export * from "./expertise/cluster/cluster.module";
export * from "./expertise/cluster/dtos/cluster.dto";
export * from "./expertise/cluster/dtos/cluster.post.dto";
export * from "./expertise/cluster/dtos/cluster.put.dto";
export * from "./expertise/cluster/dtos/cluster.relationship.dto";
// memberMeta, managerMeta, requesterMeta: defined in more than one file, left out.
export { clusterMeta } from "./expertise/cluster/entities/cluster.meta";
export * from "./expertise/cluster/entities/cluster";
export * from "./expertise/cluster/repositories/cluster.repository";
export * from "./expertise/cluster/services/cluster.service";
export * from "./expertise/community-of-expertise/community-of-expertise.module";
export * from "./expertise/community-of-expertise/dtos/community-member-role.dto";
export * from "./expertise/community-of-expertise/dtos/community-of-expertise.dto";
// CommunityOfExpertiseMembersMetaDTO, CommunityOfExpertiseMembersItemDTO: defined in more than one file, left out.
export {
  CommunityOfExpertisePostAttributesDTO,
  CommunityOfExpertisePostRelationshipsDTO,
  CommunityOfExpertisePostDataDTO,
  CommunityOfExpertisePostDTO,
} from "./expertise/community-of-expertise/dtos/community-of-expertise.post.dto";
// CommunityOfExpertiseMembersMetaDTO, CommunityOfExpertiseMembersItemDTO: defined in more than one file, left out.
export {
  CommunityOfExpertisePutAttributesDTO,
  CommunityOfExpertisePutRelationshipsDTO,
  CommunityOfExpertisePutDataDTO,
  CommunityOfExpertisePutDTO,
} from "./expertise/community-of-expertise/dtos/community-of-expertise.put.dto";
// CommunityOfExpertiseMembersMetaDTO: defined in more than one file, left out.
export {
  CommunityOfExpertiseMembersAddItemDTO,
  CommunityOfExpertiseMembersAddDTO,
  CommunityOfExpertiseMembersAddSingleDataDTO,
  CommunityOfExpertiseMembersAddSingleDTO,
  CommunityOfExpertiseMembersRemoveItemDTO,
  CommunityOfExpertiseMembersRemoveDTO,
  CommunityOfExpertiseManagersAddItemDTO,
  CommunityOfExpertiseManagersAddDTO,
  CommunityOfExpertiseManagersAddSingleDTO,
  CommunityOfExpertiseManagersRemoveItemDTO,
  CommunityOfExpertiseManagersRemoveDTO,
  CommunityOfExpertiseRequestersAddItemDTO,
  CommunityOfExpertiseRequestersAddDTO,
  CommunityOfExpertiseRequestersAddSingleDTO,
  CommunityOfExpertiseRequestersRemoveItemDTO,
  CommunityOfExpertiseRequestersRemoveDTO,
} from "./expertise/community-of-expertise/dtos/community-of-expertise.relationship.dto";
// memberMeta, managerMeta, requesterMeta: defined in more than one file, left out.
export { communityOfExpertiseMeta } from "./expertise/community-of-expertise/entities/community-of-expertise.meta";
export * from "./expertise/community-of-expertise/entities/community-of-expertise";
export * from "./expertise/community-of-expertise/repositories/community-of-expertise.repository";
export * from "./expertise/community-of-expertise/services/community-of-expertise.service";
export * from "./expertise/skill/dtos/skill-proficiency.dto";
// SkillUsersMetaDTO, SkillUsersAddSingleDataDTO, SkillUsersAddSingleDTO: defined in more than one file, left out.
export * from "./expertise/skill/dtos/skill.dto";
// SkillUsersMetaDTO, SkillUsersItemDTO: defined in more than one file, left out.
export {
  SkillPostAttributesDTO,
  SkillPostRelationshipsDTO,
  SkillPostDataDTO,
  SkillPostDTO,
} from "./expertise/skill/dtos/skill.post.dto";
// SkillUsersMetaDTO, SkillUsersItemDTO: defined in more than one file, left out.
export {
  SkillPutAttributesDTO,
  SkillPutRelationshipsDTO,
  SkillPutDataDTO,
  SkillPutDTO,
} from "./expertise/skill/dtos/skill.put.dto";
// SkillUsersMetaDTO, SkillUsersAddSingleDataDTO, SkillUsersAddSingleDTO: defined in more than one file, left out.
export {
  SkillTaxonomiesAddItemDTO,
  SkillTaxonomiesAddDTO,
  SkillTaxonomiesAddSingleDTO,
  SkillTaxonomiesRemoveItemDTO,
  SkillTaxonomiesRemoveDTO,
  SkillUsersAddItemDTO,
  SkillUsersAddDTO,
  SkillUsersRemoveItemDTO,
  SkillUsersRemoveDTO,
} from "./expertise/skill/dtos/skill.relationship.dto";
export * from "./expertise/skill/entities/skill.meta";
export * from "./expertise/skill/entities/skill";
export * from "./expertise/skill/repositories/skill.repository";
export * from "./expertise/skill/services/skill.service";
export * from "./expertise/skill/skill.module";
export * from "./expertise/taxonomy/dtos/taxonomy.dto";
export * from "./expertise/taxonomy/dtos/taxonomy.post.dto";
export * from "./expertise/taxonomy/dtos/taxonomy.put.dto";
export * from "./expertise/taxonomy/entities/taxonomy.meta";
export * from "./expertise/taxonomy/entities/taxonomy";
export * from "./expertise/taxonomy/repositories/taxonomy.repository";
export * from "./expertise/taxonomy/services/taxonomy.service";
export * from "./expertise/taxonomy/taxonomy.module";
export * from "./expertise/translations/repositories/cluster-translations.repository";
export * from "./expertise/translations/repositories/community-of-expertise-translations.repository";
export * from "./expertise/translations/services/cluster-translations.service";
export * from "./expertise/translations/services/community-of-expertise-translations.service";
export * from "./expertise/translations/translations.module";

// Common
export * from "./common/translation-patch.dto";
export * from "./common/translation.merge";
