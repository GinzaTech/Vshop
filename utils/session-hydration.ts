import { useAccountStore } from "~/hooks/useAccountStore";
import { useSessionHydrationStore } from "~/hooks/useSessionHydrationStore";
import { useUserStore } from "~/hooks/useUserStore";

let retryInFlight: Promise<void> | undefined;

/** Re-read failed stores without resetting either their credentials or disk data. */
export function retryFailedSessionHydration(): Promise<void> {
  if (retryInFlight) return retryInFlight;
  const status = useSessionHydrationStore.getState();
  const retry = Promise.allSettled([
    status.user === "failed" ? Promise.resolve().then(() => useUserStore.persist.rehydrate()) : undefined,
    status.accounts === "failed" ? Promise.resolve().then(() => useAccountStore.persist.rehydrate()) : undefined,
  ]).then(() => undefined).finally(() => {
    if (retryInFlight === retry) retryInFlight = undefined;
  });
  retryInFlight = retry;
  return retry;
}
