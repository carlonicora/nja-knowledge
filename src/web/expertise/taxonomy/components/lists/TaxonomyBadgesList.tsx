"use client";

import { TaxonomyBadge } from "../details/TaxonomyBadge";
import { TaxonomyInterface } from "../../data/TaxonomyInterface";

type TaxonomyBadgesListProps = {
  taxonomies: TaxonomyInterface[];
};

/** Ported verbatim from the earlier codebase's .../TaxonomyBadgesList.tsx. */
export function TaxonomyBadgesList({ taxonomies }: TaxonomyBadgesListProps) {
  return (
    <div className="flex w-full flex-wrap gap-2">
      {taxonomies.map((taxonomy) => (
        <TaxonomyBadge taxonomy={taxonomy} key={taxonomy.id} />
      ))}
    </div>
  );
}
