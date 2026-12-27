import React from "react";
import { StyleSheet, Text, View } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { RefractiveGlassCard } from "~/components/ui/refractive-glass";
import { CompactProfileSkinCard } from "~/features/profile/CompactProfileSkinCard";
import { styles } from "~/features/profile/profile-screen.styles";
import { getProfileCompactLayout } from "~/features/profile/profile-compact-layout";
import { COLORS, GLASS_MATERIAL } from "~/constants/DesignSystem";

jest.mock("~/components/CachedImage", () => ({ CachedImage: () => null }));
// Isolate page integration from the shared renderer owned by another slice.
jest.mock("~/components/ui/refractive-glass", () => {
  const ReactModule = require("react") as typeof React;
  return { RefractiveGlassCard: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => ReactModule.createElement("GlassCard", props, children) };
});

describe("Profile original material with retained compact geometry", () => {
  it("places crisp native skin content on its prior material without scaling its text", () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(<CompactProfileSkinCard width={104} weapon={{ weaponId: "vandal", weaponName: "Vandal", category: "Rifle", skinId: "skin", skinLevelId: "level", chromaId: "chroma", skinName: "Tên skin thực tế rất dài vẫn giữ nguyên" }} />); });
    expect(renderer.root.findAllByType(RefractiveGlassCard)).toHaveLength(0);
    const material = renderer.root.findAllByType(View).find(node => node.props.accessible);
    expect(StyleSheet.flatten(material!.props.style)).toMatchObject({ width: 104, backgroundColor: GLASS_MATERIAL.surface, minHeight: 48 });
    renderer.root.findAllByType(Text).forEach(text => {
      expect(StyleSheet.flatten(text.props.style).fontSize).toBeGreaterThanOrEqual(11);
      expect(text.props.allowFontScaling).not.toBe(false);
    });
    expect(styles.profileSkinCard.backgroundColor).toBe(COLORS.SURFACE);
    act(() => renderer.unmount());
  });

  it("keeps row cards compact while preserving a separate badge row, useful artwork height and 13dp names", () => {
    const beforeWidth = Math.floor(390 * 0.36);
    const beforeHeight = beforeWidth / 1.45 + 7 + 8 + 12 + 2 + 28;
    const afterWidth = getProfileCompactLayout(390, 1).profileSkinRowCardWidth;
    const visualHeight = Math.max(styles.profileSkinVisual.minHeight, afterWidth / styles.profileSkinVisual.aspectRatio);
    const afterHeight = visualHeight + styles.profileSkinContent.paddingTop + styles.profileSkinContent.paddingBottom + 14 + 2 + styles.profileSkinName.minHeight;
    expect(afterWidth * afterHeight).toBeLessThan(beforeWidth * beforeHeight);
    expect(visualHeight).toBeGreaterThanOrEqual(96);
    expect(visualHeight - 2 * styles.profileSkinVisual.padding - styles.profileSkinVisual.gap - styles.profileSkinBadgeRow.minHeight).toBeGreaterThanOrEqual(48);
    expect(styles.profileSkinBadgeRow.flexDirection).toBe("row");
    expect(styles.profileSkinName.fontSize).toBe(13);
  });

  it.each([320, 349, 350, 390, 430, 700])("keeps width %s within the page and increases space at large font sizes", (width) => {
    for (const fontScale of [1, 1.3, 2]) {
      const geometry = getProfileCompactLayout(width, fontScale);
      expect(geometry.profileGridCardWidth).toBeGreaterThanOrEqual(48);
      expect(geometry.profileGridCardWidth * geometry.profileGridColumns + 8 * (geometry.profileGridColumns - 1)).toBeLessThanOrEqual(width - 32);
      if (fontScale >= 1.3 || width < 350) expect(geometry.profileGridColumns).toBe(2);
    }
  });

  it("bounds the phone collection grid while leaving artwork and names room to remain readable", () => {
    const geometry = getProfileCompactLayout(390, 1);
    expect(geometry.profileGridCardWidth * geometry.profileGridColumns + 8 * (geometry.profileGridColumns - 1)).toBeLessThanOrEqual(390 - 32);
    expect(styles.profileSkinVisual.minHeight).toBeGreaterThanOrEqual(96);
    expect(styles.profileSkinName.minHeight).toBeGreaterThanOrEqual(2 * styles.profileSkinName.lineHeight);
    expect(styles.profileSkinName.fontSize).toBeGreaterThanOrEqual(13);
    expect(styles.profileSkinImageStage).toMatchObject({ flex: 1, width: "100%", overflow: "hidden" });
  });

  it("uses native scrolling without refractive scene or clipping while keeping callbacks", () => {
    const source = readFileSync(resolve(__dirname, "../features/profile/ProfileScreen.tsx"), "utf8");
    expect(source).not.toMatch(/RefractiveGlass|GlassClip|GlassFlatList|GlassScrollView/);
    expect(source).toContain("<FlatList");
    expect(source).toContain("<Animated.ScrollView");
    expect(source).toContain("getProfileCompactLayout(viewportWidth, fontScale)");
    expect(source).toContain("onScroll={handleProfileContentScroll}");
    expect(source).toContain("ref={profilePagerRef}");
    expect(source).toContain("onMomentumScrollEnd={handlePagerMomentumEnd}");
    expect(source).toContain("pickerState={focused ? pickerState : null}");
  });

  it("puts dashboard cards and rank values on their original readable native material", () => {
    const source = readFileSync(resolve(__dirname, "../components/profile/PlayerInfoView.tsx"), "utf8");
    expect(source).not.toMatch(/RefractiveGlass|GlassClip|GlassScrollView/);
    expect(source).toContain('backgroundColor: resolveThemeValue(PROFILE_INFO_COLORS, theme.mode).background');
    expect(source).toContain('style={themedStyles.rankRowValue} numberOfLines={2}');
    expect(source).toContain('textPrimary: resolveThemeValue(PROFILE_INFO_COLORS, theme.mode).textPrimary');
  });

  it("uses the Signal surface and native identity material while keeping compact artwork and readable text", () => {
    expect(styles.heroSurface.backgroundColor).toBe(COLORS.SURFACE);
    expect(styles.heroTitle.color).toBe(COLORS.TEXT_PRIMARY);
    expect(styles.heroStatLabel.fontSize).toBeGreaterThanOrEqual(11);
    expect(styles.identityImageFrame).toMatchObject({ width: "33.333333%", height: 120 });
    expect(styles.identityTitle.fontSize).toBe(13);
    expect(styles.identityTitleAction.backgroundColor).toBe(COLORS.SURFACE_MUTED);
    const hero = readFileSync(resolve(__dirname, "../features/profile/ProfileHeroCard.tsx"), "utf8");
    expect(hero).toContain("<RankSplitGroup");
    expect(hero).not.toMatch(/RefractiveGlass|GlassClip|ProfileGlassRank/);
  });
});
