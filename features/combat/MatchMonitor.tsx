import React from "react";
import { useMatchPreferences } from "~/hooks/useMatchPreferences";

export function MatchMonitor({ paused }: { paused: boolean }) {
  const enabled = useMatchPreferences(s => s.hydrated && s.values.detect);
  React.useEffect(() => { void useMatchPreferences.getState().hydrate(); }, []);
  if (!enabled) return null;
  const { default: ActiveMonitor } = require("./ActiveMonitor") as typeof import("./ActiveMonitor");
  return <ActiveMonitor paused={paused} />;
}
