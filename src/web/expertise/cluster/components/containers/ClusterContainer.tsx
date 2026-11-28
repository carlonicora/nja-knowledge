"use client";

import TranslationsTab from "../../../../common/components/translations/TranslationsTab";
import { ClusterContent } from "../details/ClusterContent";
import ClusterList from "../lists/ClusterList";
import ClusterMembersList from "../lists/ClusterMembersList";
import ClusterRequestsList from "../lists/ClusterRequestsList";
import { useClusterContext } from "../../contexts/ClusterContext";
import { ClusterInterface } from "../../data/ClusterInterface";
import { ClusterService } from "../../data/ClusterService";
import CommunityOfExpertiseList from "../../../community-of-expertise/components/lists/CommunityOfExpertiseList";
import { Tab, Tabs, TabsContent, TabsList, TabsTrigger } from "@carlonicora/nextjs-jsonapi/components";
import { useCurrentUserContext } from "@carlonicora/nextjs-jsonapi/contexts";
import { Action } from "@carlonicora/nextjs-jsonapi/core";
import { useTranslations } from "next-intl";
import { KnowledgeModules } from "../../../../knowledge.registry";

type ClusterContainerProps = {
  cluster: ClusterInterface;
  setCluster: (cluster: ClusterInterface | undefined) => void;
};

/** Same rule the package uses: `sectionKey`, else the module name, else the label. */
const tabValue = (tab: Tab): string => tab.sectionKey ?? tab.key?.name ?? tab.label;

function ClusterContainerInternal({ cluster, setCluster }: ClusterContainerProps) {
  const t = useTranslations();

  // Tab shape copied from ~/Development/wyrdli/.../ThreatContainer.tsx.
  const tabs: Tab[] = [
    {
      sectionKey: "details",
      label: t(`features.cluster.sections.details`),
      content: <ClusterContent cluster={cluster} />,
    },
    {
      key: KnowledgeModules.Cluster,
      label: t(`entities.clusters`, { count: 2 }),
      content: <ClusterList parent={cluster} />,
    },
    {
      key: KnowledgeModules.CommunityOfExpertise,
      label: t(`entities.communityofexpertises`, { count: 2 }),
      content: <CommunityOfExpertiseList cluster={cluster} />,
    },
    {
      sectionKey: "members",
      label: t(`features.cluster.sections.members`),
      content: <ClusterMembersList cluster={cluster} variant="members" propagateChanges={setCluster} />,
    },
    {
      sectionKey: "managers",
      label: t(`features.cluster.sections.managers`),
      content: <ClusterMembersList cluster={cluster} variant="managers" propagateChanges={setCluster} />,
    },
    {
      sectionKey: "requests",
      label: t(`features.cluster.sections.requests`),
      content: <ClusterRequestsList cluster={cluster} propagateChanges={setCluster} />,
    },
    {
      sectionKey: "translations",
      label: t(`features.translations.title`),
      contentLabel: <span data-testid="translations-tab">{t(`features.translations.title`)}</span>,
      content: (
        <TranslationsTab
          entity={{ id: cluster.id, translation: cluster.translation }}
          fields={["name", "description"]}
          onSave={async (language, fields) => {
            setCluster(await ClusterService.patchTranslations({ id: cluster.id, language, fields }));
          }}
        />
      ),
    },
  ];

  // The cluster opens inside the settings rail, which owns the page frame
  // (header, breadcrumb, title). So the tabs render bare, the way a settings
  // pane with tabs does in ~/Development/a360ai
  // AgreementTemplatesAndTypesContainer.tsx — a RoundPageContainer here would
  // stack a second header and title strip inside the pane.
  return (
    <Tabs defaultValue={tabValue(tabs[0])} className="flex w-full flex-col">
      <TabsList className="self-start">
        {tabs.map((tab) => (
          <TabsTrigger key={tabValue(tab)} value={tabValue(tab)}>
            {tab.contentLabel ?? tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tabValue(tab)} value={tabValue(tab)}>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}

export default function ClusterContainer() {
  const { hasPermissionToModule } = useCurrentUserContext();
  const { cluster, setCluster } = useClusterContext();
  if (!cluster) return null;
  if (!hasPermissionToModule({ module: KnowledgeModules.Cluster, action: Action.Read, data: cluster })) return null;
  return <ClusterContainerInternal cluster={cluster} setCluster={setCluster} />;
}
