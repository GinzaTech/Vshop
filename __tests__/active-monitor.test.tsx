import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import ActiveMonitor from "~/features/combat/ActiveMonitor";
import { useMatchPreferences } from "~/hooks/useMatchPreferences";

const mockSession = { id: "me", accessToken: "fake", entitlementsToken: "fake", region: "ap" };
const mockState = { user: mockSession };
const mockPush = jest.fn();
let mockPath = "/shop";
let mockActive = true;
const mockIsActive = () => mockActive;
const snapshot = (id: string) => ({ state: "live", matchId: id, party: null, partyId: null,
  currentGameMatch: { MatchID: id, MapID: "map", Players: [{ Subject: "me", TeamID: "Blue" }] } });
let mockSnapshot = snapshot("a");
const mockFetch = jest.fn(async () => mockSnapshot);
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }), usePathname: () => mockPath }));
jest.mock("~/hooks/useUserStore", () => ({ useUserStore: Object.assign(
  (selector: (state: typeof mockState) => unknown) => selector(mockState), { getState: () => mockState }) }));
jest.mock("~/hooks/useCombatStore", () => ({ useCombatStore: { getState: () => ({ fetchSession: mockFetch }) } }));
jest.mock("~/features/combat/useCombatSnapshot", () => ({ useCombatSnapshot: () => mockSnapshot }));
jest.mock("~/features/combat/useCombatScreenActivity", () => ({
  useCombatScreenActivity: () => ({ isActive: mockActive, isActiveNow: mockIsActive }),
}));
jest.mock("~/features/combat/useCombatMatchPerformance", () => ({ useCombatMatchData: () => ({ score: null }) }));
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock("~/components/ui/ContentCardTouchable", () => "ActivityBar");

it("opens each confirmed live match once, respects manual mode, pause and dedicated screens", async () => {
  jest.useFakeTimers();
  const state = useMatchPreferences.getState();
  let renderer!: TestRenderer.ReactTestRenderer;
  const render = async () => { await act(async () => { renderer.update(<ActiveMonitor paused={false} />); }); };
  try {
    useMatchPreferences.setState({ values: { ...state.values, detect: true, activity: true } });
    await act(async () => { renderer = TestRenderer.create(<ActiveMonitor paused={false} />); });
    expect(mockPush).not.toHaveBeenCalled();
    expect(renderer.root.findByProps({ testID: "match-activity" })).toBeTruthy();
    act(() => useMatchPreferences.setState({ values: { ...state.values, detect: true, autoOpen: true } }));
    expect(mockPush).toHaveBeenCalledWith("/combat_session");
    mockPath = "/combat_session";
    await render();
    mockPath = "/shop";
    await render();
    expect(mockPush).toHaveBeenCalledTimes(1);
    mockActive = false;
    await render();
    const count = mockFetch.mock.calls.length;
    await act(async () => { jest.advanceTimersByTime(30000); });
    expect(mockFetch).toHaveBeenCalledTimes(count);
    mockSnapshot = snapshot("b");
    mockActive = true;
    await render();
    expect(mockPush).toHaveBeenCalledTimes(2);
  } finally {
    act(() => renderer?.unmount());
    useMatchPreferences.setState(state);
    jest.useRealTimers();
  }
});
