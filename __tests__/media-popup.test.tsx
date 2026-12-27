import React from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { Provider as PaperProvider } from "react-native-paper";

import MediaPopup, {
  useMediaPopupStore,
} from "~/components/popups/MediaPopup";
import AppIcon from "~/components/ui/AppIcon";
import { CachedImage } from "~/components/CachedImage";

jest.mock("~/components/ui/AppIcon", () =>
  function MockAppIcon() {
    return null;
  },
);

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => ({ chromas: "Chromas", levels: "Levels" })[key] ?? key,
  }),
}));

const mockVideoStatus = jest.fn();
const mockVideoRemove = jest.fn();
jest.mock("expo-video", () => ({
  useVideoPlayer: () => ({ play: jest.fn(), status: "loading", addListener: (_type: string, callback: unknown) => {
    mockVideoStatus(callback); return { remove: mockVideoRemove };
  } }),
  VideoView: "VideoView",
}));

jest.mock("~/components/CachedImage", () => ({
  CachedImage: () => null,
}));
jest.mock("react-native-safe-area-context", () => ({ ...jest.requireActual("react-native-safe-area-context"), useSafeAreaInsets: () => ({ top: 24, bottom: 24, left: 0, right: 0 }) }));

describe("MediaPopup", () => {
  beforeEach(() => {
    mockVideoStatus.mockClear(); mockVideoRemove.mockClear();
    act(() => useMediaPopupStore.getState().hideMediaPopup());
  });
  it("clears video loading on decoder failure and removes its status subscription", () => {
    act(() => useMediaPopupStore.getState().showMediaPopup([{ cacheId: "video", group: "level", kind: "video", label: "video", uri: "https://example.com/video" }], "Video"));
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(<PaperProvider><MediaPopup /></PaperProvider>); });
    act(() => mockVideoStatus.mock.calls.at(-1)?.[0]({ status: "error" }));
    expect(renderer.root.findByProps({ testID: "media-popup-error" })).toBeDefined();
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    act(() => mockVideoStatus.mock.calls.at(-1)?.[0]({ status: "readyToPlay" }));
    act(() => renderer.root.findByType("VideoView" as React.ElementType).props.onFirstFrameRender());
    expect(renderer.root.findAllByProps({ testID: "media-popup-error" })).toHaveLength(0);
    act(() => renderer.unmount());
    expect(mockVideoRemove).toHaveBeenCalled();
  });
  it("rejects stale media completion callbacks across A to B to A and reports load errors", () => {
    const entry = (id: string) => ({ cacheId: id, group: "level" as const, kind: "image" as const, label: id, uri: `https://example.com/${id}.png` });
    act(() => useMediaPopupStore.getState().showMediaPopup([entry("A"), entry("B")], "Preview"));
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(<PaperProvider><MediaPopup /></PaperProvider>); });
    const firstLoad = renderer.root.findByType(CachedImage).props.onLoad;
    const firstError = renderer.root.findByType(CachedImage).props.onError;
    act(() => useMediaPopupStore.getState().setSelectedIndex(1));
    act(() => firstLoad());
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    act(() => useMediaPopupStore.getState().setSelectedIndex(0));
    act(() => firstError());
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    act(() => renderer.root.findByType(CachedImage).props.onError());
    expect(renderer.root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(renderer.root.findByProps({ testID: "media-popup-error" }).props.accessibilityLiveRegion).toBe("polite");
    act(() => renderer.unmount());
  });

  it("mounts its portal only when opened so it is above lazy screen modals", () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<MediaPopup />);
    });

    expect(renderer.toJSON()).toBeNull();

    act(() => renderer.unmount());

    act(() => {
      useMediaPopupStore
        .getState()
        .showMediaPopup(
          [
            {
              cacheId: "level-one",
              group: "level",
              kind: "image",
              label: "Level 1",
              uri: "https://example.com/skin.png",
            },
            {
              cacheId: "chroma-one",
              group: "chroma",
              kind: "image",
              label: "Red",
              uri: "https://example.com/red.png",
            },
          ],
          "Skin",
        );
    });

    act(() => {
      renderer = TestRenderer.create(
        <PaperProvider>
          <MediaPopup />
        </PaperProvider>,
      );
    });

    expect(
      renderer.root.findByProps({ accessibilityLabel: "Close media viewer" }),
    ).toBeDefined();
    expect(renderer.root.findByType(AppIcon).props).toMatchObject({
      name: "close",
      decorative: true,
    });
    const levelTab = renderer.root.findByProps({ testID: "media-tab-level-0" });
    const levelTabList = renderer.root.findByProps({
      testID: "media-tablist-level",
    });
    expect(levelTab).toBeDefined();
    expect(levelTabList.props.accessibilityRole).toBe("tablist");
    expect(renderer.root.findByProps({ testID: "media-tab-chroma-0" }))
      .toBeDefined();
    expect(
      StyleSheet.flatten(levelTab.props.style({ pressed: false })).minHeight,
    ).toBeGreaterThanOrEqual(44);

    act(() => {
      renderer.root.findByProps({ testID: "media-tab-chroma-0" }).props.onPress();
    });

    expect(useMediaPopupStore.getState().selectedIndex).toBe(1);

    act(() => useMediaPopupStore.getState().hideMediaPopup());

    expect(
      renderer.root.findAllByProps({
        accessibilityLabel: "Close media viewer",
      }),
    ).toHaveLength(0);
  });
});

// The native animation is exercised in authenticated-navigation.test.tsx.
jest.mock("~/components/ui/SignalTab", () => ({ children }: { children: React.ReactNode }) => children);
