import React from "react";
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import Crosshair from "~/app/(authenticated)/crosshair";
import { MatrixWave } from "~/components/ui/MatrixWave";
import GlassCard from "~/components/ui/GlassCard";
import { DESIGN_THEMES } from "~/constants/DesignSystem";
import { useThemeStore } from "~/hooks/useThemeStore";

jest.mock("~/components/ui/MatrixWave", () => ({ MatrixWave: "MatrixWave" }));
jest.mock("~/components/ui/AppViewport", () => ({
  useAppWindowDimensions: () => ({ width: 320, height: 640, fontScale: 1.5 }),
}));
jest.mock("~/hooks/useMotionPreference", () => ({ useMotionPreference: () => false }));
jest.mock("react-native-reanimated", () => {
  const { View, Easing } = require("react-native");
  return {
    __esModule: true, default: { View }, Easing, ReduceMotion: { System: "system" },
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: (factory: () => unknown) => factory(),
    withTiming: (value: number) => value, interpolate: () => 1, cancelAnimation: jest.fn(),
  };
});
jest.mock("~/components/ui/GlassCard", () => "GlassCard");
jest.mock("~/components/ui/LiquidGlassSurface", () => ({ FLAT_CARD_STYLE: {} }));
jest.mock("~/components/ui/AppIcon", () => "AppIcon");
jest.mock("~/components/ui/AppRefreshControl", () => "AppRefreshControl");
jest.mock("~/hooks/useAsyncRefresh", () => ({ useAsyncRefresh: () => ({ refreshing: false }) }));
jest.mock("~/utils/app-sync", () => ({ fullBackgroundSync: jest.fn() }));
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

it.each(["light", "dark"] as const)("keeps all four filters usable and tints the matrix in %s", mode => {
  const previous = useThemeStore.getState().mode;
  useThemeStore.setState({ mode });
  const colors = DESIGN_THEMES[mode].COLORS;
  let screen!: TestRenderer.ReactTestRenderer;
  try {
    act(() => { screen = TestRenderer.create(<Crosshair />); });
    const { root } = screen;
    const tabs = () => root.findAllByType(TouchableOpacity).filter(node => node.props.accessibilityRole === "tab");
    expect(tabs()).toHaveLength(4);
    expect(root.findByType(FlatList).props.numColumns).toBe(1);
    const card = root.findAllByType(GlassCard)[0];
    expect(StyleSheet.flatten(card.props.style).backgroundColor).toBe(colors.SELECTED);
    expect(StyleSheet.flatten(card.findAllByType(Text)[1].props.style).color).toBe(colors.ON_SELECTED);
    act(() => root.findByType(TextInput).props.onFocus());
    for (const tab of tabs()) {
      expect(StyleSheet.flatten(tab.props.style)).toMatchObject({ minHeight: 44, minWidth: 44 });
      act(() => tab.props.onPress());
      expect(tab.props.accessibilityState.selected).toBe(true);
      const pulse = tab.findByProps({ testID: "tab-dot-scope" });
      expect(StyleSheet.flatten(pulse.props.style)).toMatchObject({ top: 0, bottom: 0, left: 0, right: 0 });
      expect(pulse.findByType(MatrixWave).props).toMatchObject({
        color: mode === "light" ? colors.ON_SELECTED : colors.SIGNAL_TEXT,
        light: mode === "light",
      });
    }
    act(() => root.findByType(TextInput).props.onBlur());
  } finally {
    act(() => screen?.unmount());
    useThemeStore.setState({ mode: previous });
  }
});
