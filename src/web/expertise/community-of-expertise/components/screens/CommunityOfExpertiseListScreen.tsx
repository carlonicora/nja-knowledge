"use client";

import { CommunityOfExpertiseProvider } from "../../contexts/CommunityOfExpertiseContext";
import CommunityOfExpertiseListContainer from "../containers/CommunityOfExpertiseListContainer";

export function CommunityOfExpertiseListScreen() {
  return (
    <CommunityOfExpertiseProvider>
      <CommunityOfExpertiseListContainer />
    </CommunityOfExpertiseProvider>
  );
}
