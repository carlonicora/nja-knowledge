"use client";

// Client entry: screens, providers, containers, editors, selectors and hooks. The directive is
// also prepended to the built files by tsup's onSuccess; ./core.ts stays server-safe.

export {
  configureKnowledgeUi,
  getKnowledgeUiConfig,
  type KnowledgeTab,
  type KnowledgeTranslate,
  type KnowledgeUiConfig,
} from "./config/knowledge.ui.config";
export { default as TranslationsTab } from "./common/components/translations/TranslationsTab";
export type {
  TranslatableField,
  TranslationsTabEntity,
  TranslationsTabProps,
} from "./common/components/translations/TranslationsTab";
export { useContentLanguage } from "./common/hooks/useContentLanguage";

// Article
export { ArticleProvider, useArticleContext } from "./content/article/contexts/ArticleContext";
export { default as ArticleListContainer } from "./content/article/components/containers/ArticleListContainer";
export { default as ArticleContainer } from "./content/article/components/containers/ArticleContainer";
export { default as ArticleEditor } from "./content/article/components/forms/ArticleEditor";
export { default as ArticleMultiSelector } from "./content/article/components/forms/ArticleMultiSelector";
export { ArticleListScreen } from "./content/article/components/screens/ArticleListScreen";
export { ArticleDetailScreen } from "./content/article/components/screens/ArticleDetailScreen";

// Discussion
export { DiscussionProvider, useDiscussionContext } from "./content/discussion/contexts/DiscussionContext";
export { default as DiscussionListContainer } from "./content/discussion/components/containers/DiscussionListContainer";
export { default as DiscussionContainer } from "./content/discussion/components/containers/DiscussionContainer";
export { default as DiscussionEditor } from "./content/discussion/components/forms/DiscussionEditor";
export { default as DiscussionMultiSelector } from "./content/discussion/components/forms/DiscussionMultiSelector";
export { DiscussionListScreen } from "./content/discussion/components/screens/DiscussionListScreen";
export { DiscussionDetailScreen } from "./content/discussion/components/screens/DiscussionDetailScreen";

// DiscussionReply
export {
  DiscussionReplyProvider,
  useDiscussionReplyContext,
} from "./content/discussion-reply/contexts/DiscussionReplyContext";
export { default as DiscussionReplyListContainer } from "./content/discussion-reply/components/containers/DiscussionReplyListContainer";
export { default as DiscussionReplyContainer } from "./content/discussion-reply/components/containers/DiscussionReplyContainer";
export { default as DiscussionReplyEditor } from "./content/discussion-reply/components/forms/DiscussionReplyEditor";
export { default as DiscussionReplyMultiSelector } from "./content/discussion-reply/components/forms/DiscussionReplyMultiSelector";
export { DiscussionReplyListScreen } from "./content/discussion-reply/components/screens/DiscussionReplyListScreen";
export { DiscussionReplyDetailScreen } from "./content/discussion-reply/components/screens/DiscussionReplyDetailScreen";

// Document
export { DocumentProvider, useDocumentContext } from "./content/document/contexts/DocumentContext";
export { default as DocumentListContainer } from "./content/document/components/containers/DocumentListContainer";
export { default as DocumentContainer } from "./content/document/components/containers/DocumentContainer";
export { default as DocumentEditor } from "./content/document/components/forms/DocumentEditor";
export { default as DocumentMultiSelector } from "./content/document/components/forms/DocumentMultiSelector";
export {
  default as DocumentUploadEditor,
  type DocumentUploadEditorProps,
} from "./content/document/components/forms/DocumentUploadEditor";
export { DocumentListScreen } from "./content/document/components/screens/DocumentListScreen";
export { DocumentDetailScreen } from "./content/document/components/screens/DocumentDetailScreen";

// Cluster
export { ClusterProvider, useClusterContext } from "./expertise/cluster/contexts/ClusterContext";
export { default as ClusterListContainer } from "./expertise/cluster/components/containers/ClusterListContainer";
export { default as ClusterContainer } from "./expertise/cluster/components/containers/ClusterContainer";
export { default as ClusterEditor } from "./expertise/cluster/components/forms/ClusterEditor";
export { default as ClusterMultiSelector } from "./expertise/cluster/components/forms/ClusterMultiSelector";

// CommunityOfExpertise
export {
  CommunityOfExpertiseProvider,
  useCommunityOfExpertiseContext,
} from "./expertise/community-of-expertise/contexts/CommunityOfExpertiseContext";
export { default as CommunityOfExpertiseListContainer } from "./expertise/community-of-expertise/components/containers/CommunityOfExpertiseListContainer";
export { default as CommunityOfExpertiseContainer } from "./expertise/community-of-expertise/components/containers/CommunityOfExpertiseContainer";
export { default as CommunityOfExpertiseEditor } from "./expertise/community-of-expertise/components/forms/CommunityOfExpertiseEditor";
export { default as CommunityOfExpertiseMultiSelector } from "./expertise/community-of-expertise/components/forms/CommunityOfExpertiseMultiSelector";
export { CommunityOfExpertiseListScreen } from "./expertise/community-of-expertise/components/screens/CommunityOfExpertiseListScreen";
export { CommunityOfExpertiseDetailScreen } from "./expertise/community-of-expertise/components/screens/CommunityOfExpertiseDetailScreen";

// Taxonomy
export { TaxonomyProvider, useTaxonomyContext } from "./expertise/taxonomy/contexts/TaxonomyContext";
export { default as TaxonomyListContainer } from "./expertise/taxonomy/components/containers/TaxonomyListContainer";
export { default as TaxonomyContainer } from "./expertise/taxonomy/components/containers/TaxonomyContainer";
export { default as TaxonomyEditor } from "./expertise/taxonomy/components/forms/TaxonomyEditor";
export { default as TaxonomyMultiSelector } from "./expertise/taxonomy/components/forms/TaxonomyMultiSelector";
export { TaxonomyListScreen } from "./expertise/taxonomy/components/screens/TaxonomyListScreen";
export { TaxonomyDetailScreen } from "./expertise/taxonomy/components/screens/TaxonomyDetailScreen";

// Skill
export { SkillProvider, useSkillContext } from "./expertise/skill/contexts/SkillContext";
export { default as SkillListContainer } from "./expertise/skill/components/containers/SkillListContainer";
export { default as SkillContainer } from "./expertise/skill/components/containers/SkillContainer";
export { default as SkillEditor } from "./expertise/skill/components/forms/SkillEditor";
export { default as SkillMultiSelector } from "./expertise/skill/components/forms/SkillMultiSelector";
export { SkillListScreen } from "./expertise/skill/components/screens/SkillListScreen";
export { SkillDetailScreen } from "./expertise/skill/components/screens/SkillDetailScreen";

// AccessRequest
export { default as AccessRequestListContainer } from "./expertise/access-request/components/containers/AccessRequestListContainer";
export { AccessRequestListScreen } from "./expertise/access-request/components/screens/AccessRequestListScreen";
