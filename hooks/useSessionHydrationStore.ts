import { create } from "zustand";

type HydrationResource = "user" | "accounts";
type HydrationStatus = "pending" | "ready" | "failed";

/** Separate from persisted stores: recording a failed read must never write
 * their default credentials over the session that could not be read. */
export const useSessionHydrationStore = create<{
  user: HydrationStatus;
  accounts: HydrationStatus;
  setStatus: (resource: HydrationResource, status: HydrationStatus) => void;
}>((set) => ({
  user: "pending",
  accounts: "pending",
  setStatus: (resource, status) => set({ [resource]: status }),
}));
