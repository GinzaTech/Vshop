import { CONTENT_TIER_VISUALS, DEFAULT_CONTENT_TIER, getContentTierVisual } from "~/utils/content-tier";
import { getTierBadge } from "~/utils/tier-badge";

function luminance(hex: string) {
  const channels = [1, 3, 5].map(index => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

it.each([false, true])("distinguishes every tier with readable foregrounds, dark=%s", dark => {
  const colors = new Set<string>();
  for (const [id, tier] of Object.entries(CONTENT_TIER_VISUALS)) {
    expect(getContentTierVisual(" " + id.toUpperCase() + " ")).toBe(tier);
    expect(getContentTierVisual(null, tier.label + " Edition")).toBe(tier);
    const badge = getTierBadge(tier, dark);
    colors.add(badge.backgroundColor);
    const values = [luminance(badge.backgroundColor), luminance(badge.color)];
    expect((Math.max(...values) + 0.05) / (Math.min(...values) + 0.05)).toBeGreaterThanOrEqual(4.5);
  }
  expect(colors.size).toBe(5);
  expect(getContentTierVisual(null)).toBe(DEFAULT_CONTENT_TIER);
  expect(getContentTierVisual("__proto__")).toBe(DEFAULT_CONTENT_TIER);
});
