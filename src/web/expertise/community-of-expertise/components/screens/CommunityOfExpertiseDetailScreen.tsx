"use client";

import type { JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";
import { CommunityOfExpertiseProvider } from "../../contexts/CommunityOfExpertiseContext";
import CommunityOfExpertiseContainer from "../containers/CommunityOfExpertiseContainer";

export function CommunityOfExpertiseDetailScreen({
  dehydratedCommunityOfExpertise,
}: {
  dehydratedCommunityOfExpertise: JsonApiHydratedDataInterface;
}) {
  return (
    <CommunityOfExpertiseProvider dehydratedCommunityOfExpertise={dehydratedCommunityOfExpertise}>
      <CommunityOfExpertiseContainer />
    </CommunityOfExpertiseProvider>
  );
}
