import type { DemoSkin } from "./catalog.js";

/** Text and attribute escaping for the prototype's explicit HTML templates. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      default: return "&#39;";
    }
  });
}

// Original geometric line drawings; every glyph shares the same 24-unit grid.
const ICON_PATHS: Readonly<Record<string, string>> = {
  shop: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 3 4 3 4 0 0 3 5 3 5 0 0 3 5 3 5 0 0 3 4 3 4 0M9 20v-6h6v6"/>',
  package: '<path d="m12 3 9 5v9l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5M12 13v9M7.5 5.5l9 5v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  moon: '<path d="M21 13.2A9.2 9.2 0 0 1 10.8 3 9.2 9.2 0 1 0 21 13.2Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  heart: '<path d="M20.4 5.5a5.2 5.2 0 0 0-7.4 0L12 6.6l-1-1.1a5.2 5.2 0 0 0-7.4 7.4L12 21l8.4-8.1a5.2 5.2 0 0 0 0-7.4Z"/>',
  history: '<path d="M3 11a9 9 0 1 1 2.6 7.4M3 5v6h6M12 7v5l3 2"/>',
  settings: '<path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 2 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3H9Z"/><circle cx="12" cy="11" r="3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  arrowUp: '<path d="M6 18 18 6M6 6h12v12"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  refresh: '<path d="M20 8a8.5 8.5 0 0 0-14-3L3 8m0-5v5h5M4 16a8.5 8.5 0 0 0 14 3l3-3m0 5v-5h-5"/>',
  bell: '<path d="M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3v-5Zm4 11h6M12 1v2"/>',
  sliders: '<path d="M3 6h6m4 0h8M3 12h12m4 0h2M3 18h2m4 0h12M9 3v6m6 0v6M5 15v6"/>',
  logout: '<path d="M10 3H4v18h6m0-9h11m-5-5 5 5-5 5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  diamond: '<path d="m12 2 10 10-10 10L2 12 12 2Zm-6 10h12M12 6v12"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  volume: '<path d="m11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  link: '<path d="m10 7 2-2a5 5 0 0 1 7 7l-2 2M7 10l-2 2a5 5 0 0 0 7 7l2-2m-6-1 8-8"/>',
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
};

export function icon(name: string, size = 20): string {
  const dimension = Number.isFinite(size) ? Math.max(1, size) : 20;
  return `<svg class="icon" width="${dimension}" height="${dimension}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] ?? ICON_PATHS.more}</svg>`;
}

/** The image and fallback reserve one stable product-art footprint. */
export function art(skin: DemoSkin, className = ""): string {
  return `<span class="art-frame${className ? ` ${escapeHtml(className)}` : ""}"><img data-art src="${escapeHtml(skin.image)}" alt="${escapeHtml(skin.name)}" width="512" height="200" decoding="async" loading="lazy"><span class="art-fallback" hidden>${icon("package", 28)}<span>${escapeHtml(skin.weapon)}</span><small>Ảnh tạm thời không khả dụng</small></span></span>`;
}

const priceFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Independent inspect/save buttons keep keyboard and touch actions unambiguous. */
export function skinCard(skin: DemoSkin, saved: boolean, index?: number): string {
  const id = escapeHtml(skin.id);
  const name = escapeHtml(skin.name);
  const saveLabel = escapeHtml(`${saved ? "Bỏ lưu" : "Lưu"} ${skin.name}`);
  const price = Number.isFinite(skin.price) && skin.price >= 0 ? priceFormat.format(skin.price) : "—";
  const position = index === undefined || !Number.isFinite(index) ? "" : String(index + 1).padStart(2, "0");
  return `<article class="skin-card">
    <div class="skin-card-top"><span class="skin-tier">${escapeHtml(skin.tier)}</span><span class="skin-index">${escapeHtml(position)}</span><button class="wish-button${saved ? " is-saved" : ""}" type="button" data-action="save" data-id="${id}" aria-pressed="${saved}" aria-label="${saveLabel}" title="${saveLabel}">${icon("heart", 18)}</button></div>
    <button class="skin-art-button" type="button" data-action="inspect" data-id="${id}" aria-label="Xem ${name}">${art(skin)}<span class="skin-inspect-cue" aria-hidden="true">${icon("arrowUp", 18)}</span></button>
    <div class="skin-card-body"><span class="skin-collection">${escapeHtml(skin.collection)}</span><h3 class="skin-name">${name}</h3><div class="skin-card-bottom"><span class="skin-weapon">${escapeHtml(skin.weapon)}</span><span class="skin-price">${escapeHtml(price)} <small>VP</small></span></div></div>
  </article>`;
}

export function sectionHeading(kicker: string, title: string, action?: { label: string; action: string }): string {
  return `<div class="section-heading"><div class="section-heading-copy"><span class="eyebrow">${escapeHtml(kicker)}</span><h2>${escapeHtml(title)}</h2></div>${action ? `<button class="section-action" type="button" data-action="${escapeHtml(action.action)}">${escapeHtml(action.label)}${icon("arrow", 18)}</button>` : ""}</div>`;
}

/** Original engraved contour plate; no filters, IDs or continuously moving layers. */
export function contours(className = ""): string {
  const rings = [34, 49, 65, 82, 100, 119, 139, 160, 182, 205, 229]
    .map((radius) => `<circle cx="381" cy="193" r="${radius}"/>`).join("");
  return `<svg class="contours${className ? ` ${escapeHtml(className)}` : ""}" viewBox="0 0 560 400" width="560" height="400" fill="none" stroke="currentColor" stroke-width="0.8" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">${rings}<path d="M0 61h139v58h72M0 77h122v58h79M0 93h105v58h88M0 109h88v58h99M0 125h71v58h111M0 141h54v58h128M0 157h37v58h147M0 173h20v58h168M55 400v-56h96v-43h47M71 400v-40h96v-43h37M87 400v-24h96v-43h27M103 400v-8h96v-43h17M381 0v400M152 193h408"/><circle cx="381" cy="193" r="4"/><path d="M365 193h32m-16-16v32M43 38h16m-8-8v16M511 352h16m-8-8v16"/></svg>`;
}
