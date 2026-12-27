import React from "react";
import { View, Text } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { DESIGN_THEMES } from "~/constants/DesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
import { useThemeValue, useDesignSystem } from "~/hooks/useDesignSystem";
import { useThemeStore } from "~/hooks/useThemeStore";
import { styles as profileStyles } from "~/features/profile/profile-screen.styles";
import { MATCH_COLORS } from "~/constants/MatchTheme";
import AppearanceSelector from "~/components/settings/AppearanceSelector";
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

jest.mock("~/components/ui/AppIcon", () => "AppIcon");
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

function luminance(hex: string) {
  const [r, g, b] = hex.slice(1).match(/../g)!.map(c => parseInt(c, 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

it.each(["light", "dark"] as const)("keeps %s body, muted, selected and status labels readable", (mode) => {
  const c = DESIGN_THEMES[mode].COLORS;
  for (const background of [c.BACKGROUND, c.SURFACE, c.SURFACE_MUTED]) {
    for (const foreground of [c.TEXT_PRIMARY, c.TEXT_SECONDARY, c.TEXT_TERTIARY, c.SIGNAL_TEXT, c.SUCCESS, c.WARNING]) {
      expect({ mode, foreground, background, contrast: contrast(foreground, background) }).toEqual(expect.objectContaining({ contrast: expect.any(Number) }));
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(contrast(c.ON_SIGNAL, c.SIGNAL)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.ON_SELECTED, c.SELECTED)).toBeGreaterThanOrEqual(4.5);
  expect(resolveThemeValue(MATCH_COLORS, mode).surface).toBe(c.SURFACE);
});

it.each(["light", "dark"] as const)("keeps the %s profile hero and tab selection legible", mode => {
  const s = resolveThemeValue(profileStyles, mode);
  const c = DESIGN_THEMES[mode].COLORS;
  expect(s.heroSurface).toMatchObject({ backgroundColor: c.SURFACE, borderColor: c.BORDER, borderWidth: 1 });
  expect(s.heroSurface.backgroundColor).not.toBe(c.BACKGROUND);
  expect(s.segmentIndicator.backgroundColor).toBe(c.SELECTED);
  for (const [ink, background] of [
    [s.heroTitle.color, s.heroSurface.backgroundColor],
    [s.heroTagText.color, s.heroTagPill.backgroundColor],
    [s.heroMetaText.color, s.heroMetaPill.backgroundColor],
    [s.heroRegionText.color, s.heroRegionSurface.backgroundColor],
    [s.heroStatLabel.color, s.heroStatCard.backgroundColor],
    [s.heroStatValue.color, s.heroStatCard.backgroundColor],
    [s.heroStatIcon.tintColor, s.heroStatCard.backgroundColor],
    [s.topAvatarText.color, s.topAvatar.backgroundColor],
    [c.ON_SELECTED, s.segmentIndicator.backgroundColor],
    [c.TEXT_SECONDARY, s.segmentContainer.backgroundColor],
  ]) {
    expect(contrast(ink, background)).toBeGreaterThanOrEqual(4.5);
  }
});

it("switches static styles and direct colors together without remounting local state", async () => {
  const styles = createThemeValue(({ COLORS }) => ({ backgroundColor: COLORS.BACKGROUND }));
  let mounts = 0;
  function Screen() {
    const style = useThemeValue(styles);
    const { COLORS } = useDesignSystem();
    const [query] = React.useState("Kuronami");
    React.useEffect(() => { mounts += 1; }, []);
    return <View style={style}><Text style={{ color: COLORS.TEXT_PRIMARY }}>{query}</Text></View>;
  }
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => { useThemeStore.setState({ mode: "light" }); renderer = TestRenderer.create(<Screen />); });
  const light = renderer.root.findByType(View).props.style;
  await act(async () => { await useThemeStore.getState().setMode("dark"); });
  expect(renderer.root.findByType(View).props.style.backgroundColor).toBe(DESIGN_THEMES.dark.COLORS.BACKGROUND);
  expect(renderer.root.findByType(Text).props.style.color).toBe(DESIGN_THEMES.dark.COLORS.TEXT_PRIMARY);
  expect(renderer.root.findByType(Text).props.children).toBe("Kuronami");
  expect(mounts).toBe(1);
  expect(light.backgroundColor).toBe(DESIGN_THEMES.light.COLORS.BACKGROUND);
  expect(resolveThemeValue(styles, "dark")).toBe(resolveThemeValue(styles, "dark"));
  await act(async () => { renderer.unmount(); useThemeStore.setState({ mode: "light" }); });
});

it("exposes two named choices with checked state and retries failed persistence", async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => { useThemeStore.setState({ mode: "light", persistenceError: false }); renderer = TestRenderer.create(<AppearanceSelector />); });
  await act(async () => { await renderer.root.findByProps({ testID: "theme-dark" }).props.onPress(); });
  expect(useThemeStore.getState().mode).toBe("dark");
  expect(renderer.root.findByProps({ testID: "theme-dark" }).props.accessibilityState).toEqual({ checked: true });
  expect(renderer.root.findByProps({ testID: "theme-light" }).props.accessibilityState).toEqual({ checked: false });
  await act(async () => { useThemeStore.setState({ persistenceError: true }); });
  expect(renderer.root.findAllByProps({ accessibilityRole: "alert" }).length).toBeGreaterThan(0);
  await act(async () => { renderer.unmount(); useThemeStore.setState({ mode: "light", persistenceError: false }); });
});
