import React from "react";
import { ScrollView } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import Shop from "~/app/(authenticated)/shop";
import ShopItem from "~/components/ShopItem";

const mockRefresh = jest.fn();
const mockReload = jest.fn();
let mockOwnedId = "owned";
const mockOffers = [{ uuid: "owned", levels: [] }, { uuid: "not-owned", levels: [] }];
jest.mock("~/components/ShopItem", () => "ShopItem");
jest.mock("~/components/Countdown", () => "Countdown");
jest.mock("~/components/ui/AppIcon", () => "AppIcon");
jest.mock("~/components/ui/InfoPill", () => "InfoPill");
jest.mock("~/components/ui/EmptyStateCard", () => "EmptyStateCard");
jest.mock("~/components/ui/AppRefreshControl", () => "AppRefreshControl");
jest.mock("~/components/ui/AppViewport", () => ({ useAppWindowDimensions: () => ({ width: 390, fontScale: 1 }) }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ bottom: 24 }) }));
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock("~/hooks/useWishlistStore", () => ({ useWishlistStore: () => [] }));
jest.mock("~/hooks/useUserStore", () => ({ useUserStore: () => ({ name: "QA", balances: { vp: 0 },
  shops: { main: mockOffers, remainingSecs: { main: 60 } } }) }));
jest.mock("~/hooks/useBundleOwnership", () => ({ useBundleOwnership: () => ({
  isOwned: (item: { uuid: string }) => item.uuid === mockOwnedId, reload: mockReload,
}) }));
jest.mock("~/utils/app-sync", () => ({ refreshShopAndBalances: (...args: unknown[]) => mockRefresh(...args) }));
jest.mock("~/hooks/useAsyncRefresh", () => ({ useAsyncRefresh: (task: () => unknown) => ({ refreshing: false, onRefresh: task }) }));

it("Store forwards current inventory evidence and refreshes both offers and ownership", async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => { renderer = TestRenderer.create(<Shop />); });
  try {
    const owned = () => renderer.root.findAllByType(ShopItem).map((card) => card.props.owned);
    expect(owned()).toEqual([true, false]);
    mockOwnedId = "not-owned";
    act(() => renderer.update(<Shop />));
    expect(owned()).toEqual([false, true]);
    await act(async () => { await renderer.root.findByType(ScrollView).props.refreshControl.props.onRefresh(); });
    expect(mockRefresh).toHaveBeenCalledWith(true);
    expect(mockReload).toHaveBeenCalledTimes(1);
  } finally {
    act(() => renderer.unmount());
    mockOwnedId = "owned";
  }
});

// The native animation is exercised in authenticated-navigation.test.tsx.
jest.mock("~/components/ui/SignalTab", () => ({ children }: { children: React.ReactNode }) => children);
