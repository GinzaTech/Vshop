import { useSyncExternalStore } from "react";
import { getMetadataRevision, subscribeMetadata } from "~/utils/valorant-assets";

/** Stable scalar snapshot; catalogue screens rebuild only when metadata commits. */
export function useMetadataRevision() {
  return useSyncExternalStore(subscribeMetadata, getMetadataRevision, getMetadataRevision);
}
