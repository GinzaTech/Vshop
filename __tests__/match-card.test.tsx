import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import React from "react";
import { StyleSheet, Text } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { MatchCard } from "~/components/matches/MatchCard";
import { MATCH_COLORS } from "~/constants/MatchTheme";
import type { MatchHistoryItem, MatchResult } from "~/types/match-ui";

jest.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock("~/constants/Motion", () => ({ MOTION_SPRING: { press: {}, settle: {} } }));
jest.mock("~/components/matches/MatchImage", () => ({ MatchImage: () => null }));
jest.mock("~/utils/match-ui", () => ({
  formatMatchRelativeTime: () => "now", formatMetric: String, formatOrdinal: String,
  formatPercent: String, humanizeMatchMode: String,
}));
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: require("react-native").View },
  useSharedValue: (value: number) => ({ value }),
  useAnimatedStyle: (factory: () => object) => factory(),
  withSpring: (value: number) => value,
  ReduceMotion: { System: "system" },
}));

const makeMatch = (result: MatchResult): MatchHistoryItem => ({
  id: "match", result, mapName: "Ascent", mode: "competitive", startedAt: new Date().toISOString(),
  teamScore: 0, opponentScore: 0, agent: { id: "agent", name: "Agent" },
  placement: 1, kills: 1, deaths: 1, assists: 1, kd: 1, adr: 100, acs: 200,
});

const MATCH_COMPONENT_ROOTS = [
  "components/match-detail",
  "components/matches",
] as const;
const MATCH_IMAGE_VENDOR_ALIASES = [
  "account-outline",
  "hexagon-outline",
  "image-outline",
  "map-outline",
  "pistol",
  "shield-outline",
] as const;

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(entryPath);
    return entry.name.endsWith(".tsx") ? [entryPath] : [];
  });
}

describe("match result card", () => {
  it.each<MatchResult>(["win", "loss", "draw", "cancelled", "unknown"])("labels %s truthfully and opens its match", (result) => {
    let renderer!: TestRenderer.ReactTestRenderer;
    const open = jest.fn();
    act(() => { renderer = TestRenderer.create(<MatchCard match={makeMatch(result)} locale="en" onPress={open} />); });
    try {
      const label = `match_ui.result.${result}`;
      const button = renderer.root.findAll((node) => node.props.accessibilityRole === "button")[0];
      expect(button.props.accessibilityLabel).toContain(label);
      const text = renderer.root.findAll((node) => node.props.children === label)[0];
      expect(text).toBeDefined();
      if (result === "cancelled" || result === "unknown") {
        expect(StyleSheet.flatten(text!.props.style).color).toBe(MATCH_COLORS.textMuted);
      }
      act(() => button.props.onPress());
      expect(open).toHaveBeenCalledWith("match");
    } finally { act(() => renderer.unmount()); }
  });

  it.each([
    [undefined, null], [0, "0 RR"], [18, "+18 RR"], [-16, "-16 RR"],
  ] as const)("shows RR %s only when provided and keeps one copy of each metric", (rrChange, rrLabel) => {
    let renderer!: TestRenderer.ReactTestRenderer;
    const match = { ...makeMatch("win"), kills: 21, deaths: 12, assists: 4, rrChange };
    act(() => { renderer = TestRenderer.create(<MatchCard match={match} locale="vi" onPress={jest.fn()} />); });
    try {
      const texts = renderer.root.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(""));
      for (const label of ["kd", "acs", "kda", "adr", "hs"]) {
        expect(texts.filter(text => text === `match_ui.metrics.${label}`)).toHaveLength(1);
      }
      expect(texts).not.toContain("match_ui.metrics.trs");
      expect(texts).toContain("#1");
      expect(texts).toContain("Agent · session_labels.queue.competitive");
      expect(texts.filter(text => text.endsWith(" RR"))).toEqual(rrLabel ? [rrLabel] : []);
      const button = renderer.root.findAll(node => node.props.accessibilityRole === "button")[0];
      expect(button.props.accessibilityLabel).toContain("match_ui.metrics.kda");
      expect(button.props.accessibilityLabel).toContain("Agent");
      expect(button.props.accessibilityLabel).not.toMatch(/kills|deaths|assists/);
    } finally { act(() => renderer.unmount()); }
  });

  it("keeps a reported zero TRS instead of treating it as unavailable", () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(<MatchCard match={{ ...makeMatch("draw"), trs: 0 }} locale="en" onPress={jest.fn()} />); });
    try {
      const texts = renderer.root.findAllByType(Text).map(node => node.props.children);
      expect(texts).toContain("match_ui.metrics.trs");
      expect(texts).toContain("0");
    } finally { act(() => renderer.unmount()); }
  });

  it("keeps known vendor aliases out of every MatchImage caller prop", () => {
    const vendorAliasPattern = new RegExp(
      `\\bicon=["'](?:${MATCH_IMAGE_VENDOR_ALIASES.join("|")})["']`,
    );
    const violations = MATCH_COMPONENT_ROOTS.flatMap((root) =>
      listSourceFiles(root)
        .filter((filePath) => vendorAliasPattern.test(readFileSync(filePath, "utf8")))
        .map((filePath) => relative(process.cwd(), filePath).replaceAll("\\", "/")),
    );

    expect(violations).toEqual([]);
  });
});
