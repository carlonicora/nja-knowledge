"use client";

import { resolveField } from "../../../../common/i18n/translationResolver";
import { useContentLanguage } from "../../../../common/hooks/useContentLanguage";
import { TaxonomyInterface } from "../../data/TaxonomyInterface";
import { usePageUrlGenerator } from "@carlonicora/nextjs-jsonapi/client";
import { Badge, Link } from "@carlonicora/nextjs-jsonapi/components";
import { KnowledgeModules } from "../../../../knowledge.registry";

type TaxonomyBadgeProps = {
  taxonomy: TaxonomyInterface;
};

/**
 * Ported from the earlier codebase's .../TaxonomyBadge.tsx.
 *
 * The backup's `LeafTaxonomy` projection does not exist in this rebuild, so the
 * "parent - child" label is built from the taxonomy's own `parent`.
 */
export function TaxonomyBadge({ taxonomy }: TaxonomyBadgeProps) {
  const generateUrl = usePageUrlGenerator();
  const language = useContentLanguage();

  const name = resolveField({ original: taxonomy.name, translation: taxonomy.translation, field: "name", language });
  const parentName = taxonomy.parent
    ? resolveField({
        original: taxonomy.parent.name,
        translation: taxonomy.parent.translation,
        field: "name",
        language,
      })
    : undefined;

  const badge = <Badge variant="secondary">{parentName ? `${parentName} - ${name}` : name}</Badge>;

  return KnowledgeModules.Taxonomy.pageUrl ? (
    <Link href={generateUrl({ page: KnowledgeModules.Taxonomy, id: taxonomy.id })} data-testid="taxonomy-badge">
      {badge}
    </Link>
  ) : (
    <span data-testid="taxonomy-badge">{badge}</span>
  );
}
