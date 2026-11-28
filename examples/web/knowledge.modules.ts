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
