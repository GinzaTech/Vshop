import type { ContentTierVisual } from "./content-tier";

// Opaque pairs keep the small label legible over both artwork and price rows.
const badges = {
  Standard: ["#E3E5E9", "#343941", "#303238", "#E3E5E9"],
  Select: ["#D5E9FF", "#174A7C", "#172D45", "#89C6FF"],
  Deluxe: ["#C5F1E9", "#005A50", "#103831", "#62E4CC"],
  Premium: ["#FAD8E9", "#80204F", "#462037", "#FF91C6"],
  Exclusive: ["#FFE0C7", "#803806", "#472B19", "#FFAE72"],
  Ultra: ["#FFF0AC", "#694C00", "#3D3211", "#FFDA60"],
} as const;

export function getTierBadge(tier: ContentTierVisual, dark: boolean) {
  const pair = badges[tier.label as keyof typeof badges] ?? badges.Standard;
  return dark
    ? { backgroundColor: pair[2], color: pair[3] }
    : { backgroundColor: pair[0], color: pair[1] };
}
