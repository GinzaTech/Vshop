import React from "react";
import { FlatList } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import Gallery from "~/app/(authenticated)/gallery";
import Equip from "~/app/(authenticated)/equip";
import Agent from "~/app/(authenticated)/agent";
import { SecondaryBackButton } from "~/features/navigation/SecondaryBackButton";

const mockListeners = new Set<() => void>();
let mockRevision = 0;
let mockAssets = { skins: [] as ValorantSkin[], buddies: [] as ValorantBuddyAccessory[], sprays: [], cards: [], titles: [], flex: [] };
let mockAgents: ValorantAgent[] = [];
const mockLoadAssets = jest.fn(); const mockLoadAgents = jest.fn();
const mockNavigation = { canGoBack: jest.fn(() => false), isFocused: jest.fn(() => true), goBack: jest.fn(), navigate: jest.fn() };
function publish() { mockRevision += 1; mockListeners.forEach((listener) => listener()); }
function skin(uuid: string): ValorantSkin { return { uuid, displayName: uuid, themeUuid: "theme", assetPath: "skin", contentTierUuid: "tier", levels: [{ uuid: `${uuid}-level`, displayName: uuid, assetPath: "level" }], chromas: [] }; }
function buddy(uuid: string): ValorantBuddyAccessory { return { uuid, displayName: uuid, levels: [], isHiddenIfNotOwned: false, themeUuid: "theme", assetPath: "buddy" }; }
function agent(uuid: string): ValorantAgent { return { uuid, displayName: uuid, abilities: [], role: { uuid: "duelist", displayName: "Duelist", description: "Role", displayIcon: "" } }; }
jest.mock("~/utils/valorant-assets", () => ({
  getAssets: () => mockAssets, getAgent: () => ({ agents: mockAgents }),
  getMetadataRevision: () => mockRevision,
  subscribeMetadata: (listener: () => void) => { mockListeners.add(listener); return () => { mockListeners.delete(listener); }; },
  loadAssets: (force: boolean) => mockLoadAssets(force), loadAgent: (force: boolean) => mockLoadAgents(force),
}));
jest.mock("expo-router", () => ({ useNavigation: () => mockNavigation }));
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock("~/hooks/useWishlistStore", () => ({ useWishlistStore: () => [] }));
jest.mock("~/hooks/useFeatureStore", () => ({ useFeatureStore: () => false }));
jest.mock("~/hooks/useMotionPreference", () => ({ useMotionPreference: () => true }));
jest.mock("~/components/ui/AppViewport", () => ({ useAppWindowDimensions: () => ({ width: 390, fontScale: 1 }) }));
jest.mock("~/components/GalleryWeapon", () => "GalleryWeapon");
jest.mock("~/components/GalleryEquip", () => "GalleryEquip");
jest.mock("~/components/CachedImage", () => ({ CachedImage: "CachedImage" }));
jest.mock("~/components/ui/AppIcon", () => "AppIcon");
jest.mock("~/components/ui/AppRefreshControl", () => "AppRefreshControl");
jest.mock("react-native-paper", () => ({ Searchbar: "Searchbar" }));

let renderer: TestRenderer.ReactTestRenderer;
beforeEach(() => {
  mockRevision = 0; mockAssets = { ...mockAssets, skins: [skin("old-skin")], buddies: [buddy("old-buddy")] }; mockAgents = [agent("old-agent")];
  mockNavigation.canGoBack.mockReturnValue(false); mockNavigation.isFocused.mockReturnValue(true); jest.clearAllMocks();
  mockLoadAssets.mockImplementation(async () => { mockAssets = { ...mockAssets, skins: [skin("new-skin")], buddies: [buddy("new-buddy")] }; publish(); });
  mockLoadAgents.mockImplementation(async () => { mockAgents = [agent("new-agent")]; publish(); });
});
afterEach(() => { act(() => renderer?.unmount()); expect(mockListeners.size).toBe(0); });

it.each([["gallery", Gallery, "old-skin", "new-skin"], ["equipment", Equip, "old-buddy", "new-buddy"], ["agents", Agent, "old-agent", "new-agent"]] as const)(
  "%s refreshes its metadata and replaces the actual displayed list without remount", async (name, Screen, before, after) => {
    act(() => { renderer = TestRenderer.create(<Screen />); });
    const list = () => renderer.root.findByType(FlatList);
    const firstId = () => list().props.data[0]?.uuid ?? list().props.data[0]?.id;
    expect(firstId()).toBe(before);
    const owner = list();
    await act(async () => { await list().props.refreshControl.props.onRefresh(); });
    expect(name === "agents" ? mockLoadAgents : mockLoadAssets).toHaveBeenCalledWith(true);
    expect(firstId()).toBe(after);
    expect(list()).toBe(owner);
  },
);

it.each([false, true])("Gallery keeps its intro and provides Back with history=%s", (available) => {
  mockNavigation.canGoBack.mockReturnValue(available);
  act(() => { renderer = TestRenderer.create(<Gallery />); });
  expect(renderer.root.findByType(SecondaryBackButton)).toBeDefined();
  act(() => renderer.root.findAllByProps({ testID: "secondary-back" })[0].props.onPress());
  expect(mockNavigation.goBack).toHaveBeenCalledTimes(available ? 1 : 0);
  expect(mockNavigation.navigate.mock.calls).toEqual(available ? [] : [["settings"]]);
});

it("does not apply a retained Gallery Back event to a new focused route", () => {
  act(() => { renderer = TestRenderer.create(<Gallery />); });
  const previousBack = renderer.root.findAllByProps({ testID: "secondary-back" })[0].props.onPress;
  mockNavigation.isFocused.mockReturnValue(false);
  act(() => previousBack());
  expect(mockNavigation.goBack).not.toHaveBeenCalled();
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
});

// The native animation is exercised in authenticated-navigation.test.tsx.
jest.mock("~/components/ui/SignalTab", () => ({ children }: { children: React.ReactNode }) => children);
