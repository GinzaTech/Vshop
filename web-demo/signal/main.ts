import { SKINS, DAILY_IDS as DAILY_IDS4, NIGHT_IDS as NIGHT_IDS6, BUNDLE_IDS as BUNDLE_IDS5, type DemoSkin } from "./catalog.js";
import { filterSkins, readSavedIds, toggleSaved } from "./model.js";
import { icon, art, skinCard, sectionHeading, escapeHtml as esc, contours } from "./ui.js";
import { SIGNAL_THEME } from "../../constants/SignalTheme";
import { MOTION_DURATION } from "../../constants/MotionDurations";

type Screen = "shop" | "bundles" | "profile" | "market" | "more" | "collection" | "history";
type Preferences = { quietMotion: boolean; notifications: boolean };
const NAV: readonly { id: Screen; label: string; icon: string; number: string }[] = [
  { id: "bundles", label: "Bộ sưu tập", icon: "package", number: "01" },
  { id: "shop", label: "Cửa hàng", icon: "shop", number: "02" },
  { id: "profile", label: "Hồ sơ", icon: "user", number: "03" },
  { id: "market", label: "Chợ đêm", icon: "moon", number: "04" },
  { id: "more", label: "Khám phá", icon: "more", number: "05" },
];
const TITLES: Record<Screen, string> = {
  shop: "CỬA HÀNG", bundles: "BỘ SƯU TẬP", profile: "HỒ SƠ", market: "CHỢ ĐÊM",
  more: "KHÁM PHÁ", collection: "KHO VŨ KHÍ", history: "LỊCH SỬ ĐẤU",
};
const matches = [
  { map: "ASCENT", agent: "Jett", score: "13 : 8", kda: "24 / 12 / 6", rr: 22, won: true, time: "18:42", acs: 298 },
  { map: "HAVEN", agent: "Omen", score: "11 : 13", kda: "18 / 16 / 9", rr: -16, won: false, time: "17:56", acs: 234 },
  { map: "LOTUS", agent: "Jett", score: "13 : 10", kda: "22 / 14 / 4", rr: 19, won: true, time: "17:08", acs: 271 },
  { map: "BIND", agent: "Sova", score: "13 : 6", kda: "19 / 10 / 11", rr: 24, won: true, time: "Hôm qua", acs: 259 },
  { map: "SUNSET", agent: "Omen", score: "9 : 13", kda: "16 / 17 / 7", rr: -18, won: false, time: "Hôm qua", acs: 201 },
];
const marketDiscounts = [37, 42, 28, 49, 32, 45] as const;
const app = document.querySelector<HTMLDivElement>("#app")!;
const dialog = document.querySelector<HTMLDialogElement>("#inspector")!;
const announcer = document.querySelector<HTMLDivElement>("#announcer")!;
const savedKey = "vshop-signal-demo:saved:v1";
const preferenceKey = "vshop-signal-demo:preferences:v1";
const number = (value: number) => new Intl.NumberFormat("vi-VN").format(value);
const offerDeadline = Date.now() + ((12 * 60 + 38) * 60 + 24) * 1000;
const byId = (id: string) => SKINS.find((skin) => skin.id === id);
const fromIds = (ids: readonly string[]) => ids.flatMap((id) => { const skin = byId(id); return skin ? [skin] : []; });
let screen: Screen = "shop";
let saved = readSavedIds(readStorage(savedKey) ?? [DAILY_IDS4[0], DAILY_IDS4[2]]);
let preferences = readPreferences();
let query = "";
let weapon = "all";
let sort: "featured" | "price-asc" | "name" = "featured";
let savedOnly = false;
let profileTab: "overview" | "loadout" = "overview";
let revealed = new Set<string>();
let equipped = SKINS[0].id;
let activeSkin: DemoSkin | null = null;
let activeVariant = 0;
let activeLevel = 0;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let returnFocus: HTMLElement | null = null;
let returnSelector: string | null = null;
let clockTimer: ReturnType<typeof setInterval> | undefined;

function updateClock(): void {
  const seconds = Math.max(0, Math.ceil((offerDeadline - Date.now()) / 1000));
  const value = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0")).join(" : ");
  document.querySelectorAll("[data-demo-countdown]").forEach((item) => { item.textContent = value; });
}

function readStorage(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function writeStorage(key: string, value: unknown): void {
  try { window.localStorage.setItem(key, JSON.stringify(value)); }
  catch { toast("Đã cập nhật trong phiên này. Trình duyệt đang chặn lưu trữ."); }
}
function readPreferences(): Preferences {
  try {
    const value: unknown = JSON.parse(readStorage(preferenceKey) ?? "null");
    if (typeof value === "object" && value !== null && "quietMotion" in value && "notifications" in value) {
      return { quietMotion: value.quietMotion === true, notifications: value.notifications === true };
    }
  } catch { /* Invalid demo preferences use the safe defaults. */ }
  return { quietMotion: false, notifications: true };
}
function toast(message: string): void {
  if (toastTimer) clearTimeout(toastTimer);
  announcer.textContent = message;
  announcer.classList.add("visible");
  toastTimer = setTimeout(() => announcer.classList.remove("visible"), 3400);
}
function applyTheme(): void {
  for (const [key, value] of Object.entries(SIGNAL_THEME)) {
    if (typeof value === "string") document.documentElement.style.setProperty(`--${key}`, value);
  }
  for (const [key, value] of Object.entries(MOTION_DURATION)) {
    document.documentElement.style.setProperty(`--motion-${key}`, `${value}ms`);
  }
  for (const [key, value] of Object.entries(SIGNAL_THEME.radius)) {
    document.documentElement.style.setProperty(`--radius-${key}`, `${value}px`);
  }
  document.documentElement.dataset.quietMotion = String(preferences.quietMotion);
}
function navButton(item: typeof NAV[number]): string {
  const active = item.id === screen || (item.id === "more" && (screen === "collection" || screen === "history"));
  return `<button class="nav-item${active ? " active" : ""}" data-action="navigate" data-screen="${item.id}" ${active ? 'aria-current="page"' : ""}>
    ${icon(item.icon)}<span>${item.label}</span><small>${item.number}</small>${item.id === "market" ? '<i class="nav-dot" aria-hidden="true"></i>' : ""}</button>`;
}
function render(): void {
  app.innerHTML = `<aside class="sidebar" aria-label="Điều hướng chính">
      <a class="brand" href="#shop" aria-label="VShop — Cửa hàng"><span class="brand-mark" aria-hidden="true">V<span>/</span></span><span>VSHOP<small>THE SIGNAL EDITION</small></span></a>
      <p class="rail-label mono">KHÔNG GIAN CỦA BẠN</p>
      <nav>${NAV.map(navButton).join("")}</nav>
      <div class="rail-divider"></div><p class="rail-label mono">THƯ VIỆN</p>
      <button class="nav-item ${screen === "collection" ? "active" : ""}" data-action="navigate" data-screen="collection">${icon("grid")}<span>Kho vũ khí</span><small>${SKINS.length}</small></button>
      <button class="nav-item" data-action="wishlist">${icon("heart")}<span>Đã lưu</span><small data-saved-count>${saved.size.toString().padStart(2, "0")}</small></button>
      <button class="nav-item ${screen === "history" ? "active" : ""}" data-action="navigate" data-screen="history">${icon("history")}<span>Lịch sử đấu</span>${icon("arrow", 14)}</button>
      <div class="rail-bottom"><div class="signal-note"><span class="status-dot"></span><span class="mono">KHÁC BIỆT LÀ MỘT LỰA CHỌN.</span><div class="signal-wave" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<i style="--bar:${10 + (i * 17 % 31)}px"></i>`).join("")}</div></div>
      <button class="rail-account" data-action="account"><span class="avatar">K</span><span><strong>KONA<span class="muted">#DEV</span></strong><small>Châu Á · Cấp 247</small></span>${icon("chevron", 16)}</button></div>
    </aside>
    <div class="workspace"><header class="topbar"><a class="mobile-brand" href="#shop" aria-label="VShop — Cửa hàng">V<span>/</span></a>
      <div class="breadcrumb mono">VSHOP <span>/</span> <b id="breadcrumb-label">CỬA HÀNG</b></div><span class="demo-label mono"><i></i> BẢN DEMO</span>
      <div class="wallet" aria-label="Ví mẫu: 2450 VP và 185 Radianite"><span><b class="vp-symbol">V</b> 2.450</span><span class="rad-balance"><b class="rad-symbol">R</b> 185</span></div>
      <button class="icon-button top-settings" data-action="navigate" data-screen="more" aria-label="Cài đặt">${icon("settings")}</button></header>
      <main id="content" tabindex="-1"></main><footer class="page-footer"><span>VSHOP <b>×</b> SIGNAL</span><span class="mono">DỮ LIỆU MẪU / KHÔNG KẾT NỐI TÀI KHOẢN RIOT</span><a href="https://github.com/mexicat/pdoom-video" target="_blank" rel="noreferrer">NGUỒN CẢM HỨNG ${icon("arrowUp", 12)}</a></footer>
    </div><nav class="mobile-nav" aria-label="Điều hướng trên điện thoại">${NAV.map(navButton).join("")}</nav>`;
  renderScreen();
}
function pageHead(kicker: string, subtitle: string, action = ""): string {
  return `<div class="page-head"><div><p class="eyebrow">${kicker}</p><h1>${TITLES[screen]}<span class="heading-period">.</span></h1><p class="page-subtitle">${subtitle}</p></div>${action}</div>`;
}
function shopScreen(): string {
  const hero = SKINS[0];
  const blade = fromIds(BUNDLE_IDS5).find((skin) => skin.weapon === "Melee") ?? fromIds(BUNDLE_IDS5)[4];
  const savedSkins = SKINS.filter((skin) => saved.has(skin.id)).slice(0, 2);
  return `${pageHead("23.10 / CHÀO BUỔI TỐI, KONA", "Một gu riêng. Một kho vũ khí.", '<span class="region-label mono"><span class="status-dot"></span> AP / SINGAPORE</span>')}
    <div class="store-feature"><section class="hero-plate"><div class="plate-top mono"><span>01 / BỘ SƯU TẬP TIÊU ĐIỂM</span><span>EXCLUSIVE EDITION</span></div>
      ${contours("hero-contours")}<div class="hero-copy"><span class="eyebrow">SỰ TĨNH LẶNG MANG HÌNH HÀI MỚI</span><h2>KURONAMI</h2><p class="serif">Giữa tâm bão, chỉ còn bạn.</p></div>
      <div class="hero-art">${art(hero, "hero-rifle")}${blade ? art(blade, "hero-blade") : ""}<span class="art-axis axis-x" aria-hidden="true"></span><span class="art-axis axis-y" aria-hidden="true"></span><span class="hero-coordinate mono" aria-hidden="true">35° 41′ N / 139° 41′ E</span></div>
      <div class="hero-bottom"><button class="button primary" data-action="navigate" data-screen="bundles">Khám phá bộ sưu tập ${icon("arrow", 17)}</button><span class="mono">05 VẬT PHẨM <span class="muted">/</span> 9.500 VP</span></div></section>
      <aside class="watchlist-plate paper"><div class="plate-top mono"><span>TÍN HIỆU CỦA BẠN</span>${icon("heart", 17)}</div><div class="watchlist-heading"><h2>ĐÚNG GU.<br>ĐÚNG LÚC.</h2><span class="serif">Chờ một lần xuất hiện.</span></div>
        <div class="watchlist-number"><strong data-saved-count>${saved.size.toString().padStart(2, "0")}</strong><span class="mono">VẬT PHẨM<br>ĐANG THEO DÕI</span>${icon("arrowUp", 27)}</div>
        <div class="watchlist-items">${savedSkins.length ? savedSkins.map((skin) => `<button data-action="inspect" data-id="${skin.id}">${art(skin)}<span>${esc(skin.name)}</span>${icon("chevron", 14)}</button>`).join("") : '<p>Lưu skin bạn thích để tìm lại tại đây.</p>'}</div>
        <button class="text-button" data-action="wishlist">Xem danh sách của bạn ${icon("arrow", 17)}</button></aside></div>
    ${sectionHeading("02 / LỰA CHỌN HÔM NAY", "Bốn cơ hội. Một phong cách.")}
    <div class="daily-meta mono"><span>THỜI GIAN CÒN LẠI / ƯU ĐÃI MẪU</span><span>${icon("history", 14)} <b data-demo-countdown aria-label="Thời gian còn lại của ưu đãi mẫu">12 : 38 : 24</b></span></div>
    <div class="skin-grid daily-grid">${fromIds(DAILY_IDS4).map((skin, i) => skinCard(skin, saved.has(skin.id), i)).join("")}</div>
    <button class="market-strip" data-action="navigate" data-screen="market"><span class="strip-icon">${icon("moon", 25)}</span><span><b>ĐÊM NAY, CÓ MỘT TÍN HIỆU KHÁC.</b><small>Sáu thẻ ưu đãi đang chờ bạn mở.</small></span><span class="mono strip-discount">ĐẾN −49%</span>${icon("arrow", 23)}</button>`;
}
function bundlesScreen(): string {
  const skins = fromIds(BUNDLE_IDS5);
  return `${pageHead("01 / NHỮNG THIẾT KẾ ĐỒNG ĐIỆU", "Câu chuyện hoàn chỉnh, trong từng chi tiết.")}
    <section class="bundle-plate">${contours("bundle-contours")}<div class="plate-top mono"><span>COLLECTION / 001</span><span>05 VẬT PHẨM</span></div><div class="bundle-title"><span class="eyebrow">KURONAMI</span><h2>TÂM BÃO<span>.</span></h2><p class="serif">Nước không có hình. Phong cách thì có.</p></div>
      <div class="bundle-art">${skins.slice(0, 3).map((skin, i) => `<button class="bundle-weapon bundle-weapon-${i}" data-action="inspect" data-id="${skin.id}" aria-label="Xem ${esc(skin.name)}">${art(skin)}</button>`).join("")}</div>
      <div class="bundle-bottom"><div><span class="eyebrow">BỘ SƯU TẬP MẪU</span><strong>9.500 <small>VP</small></strong></div><button class="button primary" data-action="inspect" data-id="${skins[0].id}">Xem cận cảnh ${icon("arrow", 17)}</button><span class="mono">EXCLUSIVE<br>FIVE OF A KIND.</span></div></section>
    ${sectionHeading("THIẾT KẾ ĐỒNG BỘ", "Từng mảnh của cơn bão.")}
    <div class="skin-grid bundle-grid">${skins.map((skin, i) => skinCard(skin, saved.has(skin.id), i)).join("")}</div>
    <div class="editorial-note"><span class="mono">GHI CHÚ / 001</span><p>Chọn một vật phẩm để xem biến thể, cấp độ và lưu vào danh sách yêu thích.</p>${icon("arrowUp", 24)}</div>`;
}
function marketScreen(): string {
  const discounts = marketDiscounts;
  return `${pageHead("04 / NHỮNG CƠ HỘI SAU HOÀNG HÔN", "Không phải ngày nào cũng gặp. Không phải ai cũng giống ai.")}
    <section class="market-intro"><div><span class="eyebrow">NIGHT.MARKET / ĐANG MỞ</span><h2>SAU NỬA ĐÊM,<br>MỌI THỨ <i>KHÁC ĐI.</i></h2></div><div class="market-control"><span class="mono"><span class="status-dot"></span> ĐÃ MỞ ${revealed.size} / 06 THẺ</span><button class="button primary" data-action="reveal-all" ${revealed.size === 6 ? "disabled" : ""}>${revealed.size === 6 ? "Đã mở tất cả" : "Mở tất cả ưu đãi"} ${icon("arrow", 18)}</button></div></section>
    <div class="night-grid">${fromIds(NIGHT_IDS6).map((skin, i) => {
      const opened = revealed.has(skin.id);
      return `<article class="night-card ${opened ? "revealed" : "sealed"}">${opened ? `<div class="night-top mono"><span>ƯU ĐÃI / 0${i + 1}</span><b>−${discounts[i]}%</b></div><button class="night-art" data-action="inspect" data-id="${skin.id}" aria-label="Xem ${esc(skin.name)}">${art(skin)}</button><div class="night-info"><span class="eyebrow">${esc(skin.tier)}</span><h3>${esc(skin.name)}</h3><div><strong>${number(Math.round(skin.price * (1 - discounts[i] / 100)))} <small>VP</small></strong><s>${number(skin.price)}</s><button class="icon-button" data-action="save" data-id="${skin.id}" aria-label="${saved.has(skin.id) ? "Bỏ lưu" : "Lưu"} ${esc(skin.name)}" aria-pressed="${saved.has(skin.id)}">${icon("heart", 19)}</button></div></div>` : `<button class="sealed-button" data-action="reveal" data-id="${skin.id}" aria-label="Mở thẻ ưu đãi ${i + 1}"><span class="mono">NIGHT.MARKET</span><span class="sealed-emblem" aria-hidden="true">${contours()}${icon("diamond", 42)}</span><span class="sealed-number">0${i + 1}</span><span class="mono sealed-cta">CHẠM ĐỂ MỞ ${icon("arrow", 16)}</span></button>`}</article>`;
    }).join("")}</div><p class="disclaimer mono">ƯU ĐÃI VÀ GIÁ TRONG BẢN DEMO ĐƯỢC MÔ PHỎNG. KHÔNG THỂ MUA VẬT PHẨM.</p>`;
}
function collectionScreen(): string {
  return `${pageHead("THƯ VIỆN / MỌI PHONG CÁCH ĐỀU CÓ CHỖ", "Tìm món đồ tiếp theo. Hoặc gặp lại một thiết kế yêu thích.")}
    <div class="collection-toolbar"><label class="search-field">${icon("search", 19)}<input id="skin-search" type="search" placeholder="Tìm skin, vũ khí, bộ sưu tập…" aria-label="Tìm skin" value="${esc(query)}" autocomplete="off"><kbd>/</kbd></label>
      <label class="select-field"><span class="sr-only">Lọc vũ khí</span><select id="weapon-filter"><option value="all">Tất cả vũ khí</option>${Array.from(new Set(SKINS.map((skin) => skin.weapon))).map((item) => `<option ${weapon === item ? "selected" : ""}>${esc(item)}</option>`).join("")}</select>${icon("chevron", 15)}</label>
      <label class="select-field"><span class="sr-only">Sắp xếp</span><select id="sort-filter"><option value="featured" ${sort === "featured" ? "selected" : ""}>Nổi bật</option><option value="price-asc" ${sort === "price-asc" ? "selected" : ""}>Giá tăng dần</option><option value="name" ${sort === "name" ? "selected" : ""}>Tên A–Z</option></select>${icon("chevron", 15)}</label>
      <button class="filter-toggle" data-action="saved-filter" aria-pressed="${savedOnly}">${icon("heart", 17)} Đã lưu <span data-saved-count>${saved.size}</span></button></div>
      <div class="collection-summary mono"><span id="result-count"></span><span>THE ARCHIVE / VOL. 01</span></div><div id="collection-results" class="skin-grid collection-grid"></div>`;
}
function renderResults(): void {
  const results = document.querySelector("#collection-results");
  if (!results) return;
  const filtered = filterSkins(SKINS, { query, weapon, sort, savedOnly }, saved);
  document.querySelector("#result-count")!.textContent = `${filtered.length.toString().padStart(2, "0")} VẬT PHẨM${savedOnly ? " / ĐÃ LƯU" : ""}`;
  results.innerHTML = filtered.length ? filtered.map((skin, i) => skinCard(skin, saved.has(skin.id), i)).join("") : `<div class="empty-state">${icon("search", 36)}<h2>${savedOnly && !saved.size ? "Một danh sách đang chờ dấu ấn của bạn." : "Chưa tìm thấy thiết kế này."}</h2><p>Thử một tên khác, bỏ bộ lọc hoặc lưu skin từ cửa hàng.</p><button class="button secondary" data-action="reset-filters">Xem tất cả vật phẩm ${icon("arrow", 17)}</button></div>`;
}
function profileScreen(): string {
  const skin = byId(equipped) ?? SKINS[0];
  return `${pageHead("03 / HỒ SƠ NGƯỜI CHƠI", "Phong cách là của bạn. Những con số cũng vậy.", '<button class="button secondary" data-action="account">Tài khoản mẫu '+icon("chevron", 16)+'</button>')}
    <section class="profile-identity"><div class="identity-main"><span class="profile-avatar">K<span>247</span></span><div><span class="eyebrow">CHÂU Á / CẤP ĐỘ 247</span><h2>KONA<span>#DEV</span></h2><p><span class="status-dot"></span> Sẵn sàng cho trận tiếp theo.</p></div></div><div class="rank-block"><div class="rank-glyph">${icon("diamond", 48)}</div><div><span class="eyebrow">XẾP HẠNG HIỆN TẠI</span><strong>DIAMOND 1</strong><span class="mono">68 / 100 RR</span></div></div></section>
    <div class="profile-tabs" role="tablist" aria-label="Nội dung hồ sơ"><button id="tab-overview" role="tab" tabindex="${profileTab === "overview" ? 0 : -1}" aria-selected="${profileTab === "overview"}" aria-controls="profile-panel" data-action="profile-tab" data-tab="overview">Tổng quan</button><button id="tab-loadout" role="tab" tabindex="${profileTab === "loadout" ? 0 : -1}" aria-selected="${profileTab === "loadout"}" aria-controls="profile-panel" data-action="profile-tab" data-tab="loadout">Trang bị mẫu</button><span class="mono">MÙA HIỆN TẠI / 30 TRẬN</span></div>
    <div id="profile-panel" role="tabpanel" aria-labelledby="tab-${profileTab}" tabindex="0">${profileTab === "overview" ? `<div class="stats-grid">${[["TỶ LỆ THẮNG", "60", "%", "+8% so với mùa trước"], ["K / D", "1.19", "", "497 hạ gục / 418 lần ngã"], ["HEADSHOT", "28.6", "%", "Mỗi viên đạn đều có ý nghĩa"], ["ACS TRUNG BÌNH", "238", "", "Qua 30 trận xếp hạng"]].map(([label, value, unit, detail]) => `<article class="stat-block"><span class="eyebrow">${label}</span><strong>${value}<small>${unit}</small></strong><span class="muted">${detail}</span></article>`).join("")}</div>
      <div class="profile-lower"><section class="performance-plate paper"><div class="plate-top mono"><span>HIỆU SUẤT / 7 TRẬN GẦN NHẤT</span>${icon("target", 18)}</div><div class="chart-title"><h3>ĐƯỜNG ĐI LÊN.</h3><span class="serif">Từng vòng đấu, một tốt hơn.</span></div><svg class="performance-chart" viewBox="0 0 600 160" role="img" aria-label="ACS bảy trận: 201, 234, 219, 259, 271, 238, 298"><path class="chart-grid" d="M15 30H585M15 80H585M15 130H585M15 10V145M110 10V145M205 10V145M300 10V145M395 10V145M490 10V145M585 10V145"/><path class="chart-line" d="M15 125L110 82L205 101L300 57L395 43L490 76L585 20"/><circle cx="585" cy="20" r="5"/><text x="535" y="14">298 ACS</text></svg><div class="chart-caption mono"><span>TRẬN 01</span><span>TRẬN 07</span></div></section>
      <section class="loadout-preview"><div class="plate-top mono"><span>TRANG BỊ ĐANG CHỌN</span>${icon("target", 18)}</div>${art(skin)}<h3>${esc(skin.name)}</h3><button class="text-button" data-action="profile-tab" data-tab="loadout">Chỉnh trang bị mẫu ${icon("arrow", 17)}</button></section></div>` : `<div class="loadout-picker"><div class="editorial-note"><span class="mono">TRANG BỊ TRONG DEMO</span><p>Chọn thiết kế cho hồ sơ mẫu. Thao tác chỉ đổi bản xem trước này.</p></div><div class="skin-grid collection-grid">${SKINS.filter((item) => item.weapon === "Vandal" || item.weapon === "Phantom").map((item) => `<article class="loadout-option ${equipped === item.id ? "selected" : ""}"><button data-action="equip-demo" data-id="${item.id}" aria-pressed="${equipped === item.id}">${art(item)}<h3>${esc(item.name)}</h3><span>${equipped === item.id ? icon("check", 16) + " Đang chọn" : "Chọn cho hồ sơ mẫu"}</span></button></article>`).join("")}</div></div>`}</div>
    ${sectionHeading("NHỊP ĐẤU GẦN ĐÂY", "Mỗi trận là một câu chuyện.", { label: "Tất cả trận đấu", action: "history" })}${matchRows(matches.slice(0, 3))}`;
}
function matchRows(items: typeof matches): string {
  return `<div class="match-list">${items.map((match) => `<button class="match-row ${match.won ? "won" : "lost"}" data-action="match" data-match="${matches.indexOf(match)}"><span class="match-result mono">${match.won ? "THẮNG" : "THUA"}</span><span class="match-map"><strong>${match.map}</strong><small>${match.agent} / Xếp hạng</small></span><strong class="match-score">${match.score}</strong><span class="match-kda mono">${match.kda}<small>K / D / A</small></span><span class="match-rr mono">${match.rr > 0 ? "+" : ""}${match.rr} RR</span><span class="match-time mono">${match.time}</span>${icon("arrow", 17)}</button>`).join("")}</div>`;
}
function historyScreen(): string {
  return `${pageHead("THƯ VIỆN / NHÌN LẠI ĐỂ ĐI XA HƠN", "Từ từng quyết định nhỏ, đến kết quả cuối cùng.")}
    <div class="history-summary paper"><div><span class="eyebrow">05 TRẬN GẦN NHẤT</span><h2>3 THẮNG <span>/ 2 THUA</span></h2></div><div><strong>+31</strong><span class="mono">RANK RATING</span></div><span class="serif">Cứ tiến lên.</span></div>${sectionHeading("PHIÊN ĐẤU MẪU", "Những dấu mốc gần đây.")}${matchRows(matches)}<div class="editorial-note"><span class="mono">HỒ SƠ / KONA#DEV</span><p>Chọn một trận để xem bảng điểm và nhịp độ từng vòng đấu.</p></div>`;
}
function moreScreen(): string {
  return `${pageHead("05 / KHÔNG GIAN CỦA RIÊNG BẠN", "Mọi thứ vừa vặn với cách bạn chơi.")}
    <button class="account-plate paper" data-action="account"><span class="avatar">K</span><span><span class="eyebrow">TÀI KHOẢN ĐANG XEM</span><strong>KONA<span>#DEV</span></strong><span class="mono">CHÂU Á · CẤP 247 · TÀI KHOẢN MẪU</span></span>${icon("arrowUp", 28)}</button>
    <div class="settings-layout"><section>${sectionHeading("LỐI ĐI NHANH", "Tiếp tục khám phá.")}<div class="shortcut-list">${[["collection", "grid", "Kho vũ khí", "Tất cả thiết kế trong một không gian"], ["wishlist", "heart", "Danh sách yêu thích", "Những món đồ bạn đang chờ"], ["history", "history", "Lịch sử đấu", "Nhìn lại hành trình của bạn"], ["bundles", "package", "Bộ sưu tập", "Các thiết kế cùng một câu chuyện"]].map(([target, glyph, title, text], i) => `<button data-action="${target === "wishlist" ? "wishlist" : "navigate"}" data-screen="${target}"><span class="mono shortcut-number">0${i + 1}</span>${icon(glyph, 22)}<span><strong>${title}</strong><small>${text}</small></span>${icon("arrow", 19)}</button>`).join("")}</div></section>
    <section>${sectionHeading("TÙY CHỈNH", "Một nhịp điệu riêng.")}<div class="preferences-panel"><div class="preference-row"><span>${icon("eye", 21)}<span><strong>Giảm chuyển động</strong><small>Chuyển trạng thái tức thì, ít hiệu ứng hơn.</small></span></span><button class="switch" role="switch" aria-checked="${preferences.quietMotion}" aria-label="Giảm chuyển động" data-action="toggle-motion"><i></i></button></div>
      <div class="preference-row"><span>${icon("bell", 21)}<span><strong>Thông báo trong demo</strong><small>Hiện xác nhận khi lưu vật phẩm.</small></span></span><button class="switch" role="switch" aria-checked="${preferences.notifications}" aria-label="Thông báo trong demo" data-action="toggle-notifications"><i></i></button></div>
      <div class="preference-row"><span>${icon("sun", 21)}<span><strong>Giao diện</strong><small>Signal / Nền mực, cam tín hiệu</small></span></span><span class="mono selected-label">ĐANG DÙNG ${icon("check", 15)}</span></div><div class="preference-row"><span>${icon("link", 21)}<span><strong>Kết nối tài khoản</strong><small>Bản demo dùng dữ liệu mẫu cục bộ.</small></span></span><span class="mono muted">DEMO</span></div></div>
      <div class="about-note"><span class="eyebrow">VSHOP / SIGNAL EDITION</span><p>Một hướng nhìn mới cho kho vũ khí của bạn. Cảm hứng từ typography và nét vẽ kỹ thuật của P(doom).</p><button class="text-button" data-action="about">Về bản thử nghiệm ${icon("arrowUp", 16)}</button></div></section></div>`;
}
function renderScreen(): void {
  const content = document.querySelector<HTMLDivElement>("#content")!;
  content.innerHTML = screen === "shop" ? shopScreen() : screen === "bundles" ? bundlesScreen() : screen === "market" ? marketScreen() : screen === "collection" ? collectionScreen() : screen === "profile" ? profileScreen() : screen === "history" ? historyScreen() : moreScreen();
  document.querySelector("#breadcrumb-label")!.textContent = TITLES[screen];
  document.title = `${TITLES[screen]} — VShop Signal`;
  if (screen === "collection") renderResults();
  updateClock();
}
function navigate(next: Screen, addHistory = true): void {
  if (dialog.open) dialog.close();
  screen = next;
  if (addHistory && window.location.hash !== `#${next}`) window.history.pushState(null, "", `#${next}`);
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector<HTMLElement>("#content")?.focus({ preventScroll: true });
}
function openDialog(content: string): void {
  if (!dialog.open) {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const action = returnFocus?.dataset.action;
    const id = returnFocus?.dataset.id;
    returnSelector = action ? `[data-action="${CSS.escape(action)}"]${id ? `[data-id="${CSS.escape(id)}"]` : ""}` : null;
  }
  dialog.innerHTML = `<button class="dialog-close icon-button" data-action="close" aria-label="Đóng">${icon("close", 22)}</button>${content}`;
  if (!dialog.open) dialog.showModal();
}
function skinDialog(): void {
  if (!activeSkin) return;
  const skin = activeSkin;
  const variant = skin.variants[activeVariant];
  const shownSkin = variant?.image ? { ...skin, image: variant.image } : skin;
  const offerIndex = screen === "market" && revealed.has(skin.id) ? NIGHT_IDS6.indexOf(skin.id) : -1;
  const discount = offerIndex >= 0 ? marketDiscounts[offerIndex] : undefined;
  const offerPrice = discount === undefined ? skin.price : Math.round(skin.price * (1 - discount / 100));
  openDialog(`<div class="inspector-layout"><div class="inspector-stage">${contours("inspector-contours")}<div class="plate-top mono"><span>VSHOP / CẬN CẢNH</span><span>0${SKINS.indexOf(skin) + 1}</span></div>${art(shownSkin)}<span class="inspector-stamp mono">${esc(skin.weapon)} / ${esc(skin.tier)}</span></div>
    <div class="inspector-info"><span class="eyebrow">${esc(skin.collection)} / ${esc(skin.tier)}</span><h2 id="dialog-title">${esc(skin.name)}</h2><p>${esc(skin.description)}</p><div class="inspector-price"><strong>${number(offerPrice)}</strong><span class="mono">${discount === undefined ? "VP / GIÁ GỐC MẪU" : `VP / CHỢ ĐÊM −${discount}%<br><s>${number(skin.price)} VP</s>`}</span></div>
      <div class="variant-section"><span class="eyebrow">PHIÊN BẢN / ${esc(variant?.name ?? "Nguyên bản")}</span><div class="variant-options">${skin.variants.map((item, i) => `<button class="variant ${activeVariant === i ? "selected" : ""}" data-action="variant" data-index="${i}" style="--variant:${esc(item.color)}" aria-label="Biến thể ${esc(item.name)}" aria-pressed="${activeVariant === i}">${activeVariant === i ? icon("check", 16) : ""}</button>`).join("")}</div>${variant && !variant.image && activeVariant > 0 ? '<small class="muted">Ảnh gốc được giữ; màu đánh dấu là bản xem thử.</small>' : ""}</div>
      <div class="level-section"><span class="eyebrow">CẤP ĐỘ THIẾT KẾ</span><div class="level-options">${["Nguyên bản", "Hiệu ứng", "Hoạt ảnh", "Kết liễu"].map((level, i) => `<button data-action="level" data-index="${i}" aria-pressed="${activeLevel === i}"><span class="mono">0${i + 1}</span>${level}</button>`).join("")}</div><p class="level-description">${["Thiết kế nguyên bản với đầy đủ chi tiết và chất liệu.", "Lớp hiệu ứng hình ảnh tạo nên dấu ấn của dòng skin.", "Hoạt ảnh đặc trưng khi trang bị và nạp đạn.", "Hiệu ứng kết liễu đặc trưng của bộ sưu tập."][activeLevel]} <span class="muted">Mô tả mẫu; demo không phát video.</span></p></div>
      <button class="button ${saved.has(skin.id) ? "secondary" : "primary"} inspector-save" data-action="save" data-id="${skin.id}" aria-pressed="${saved.has(skin.id)}">${icon(saved.has(skin.id) ? "check" : "heart", 18)} ${saved.has(skin.id) ? "Đã lưu trong danh sách" : "Lưu vào danh sách yêu thích"}</button><p class="disclaimer mono">CHỈ XEM TRƯỚC / KHÔNG THỰC HIỆN MUA HÀNG</p></div></div>`);
}
function matchDialog(index: number): void {
  const match = matches[index];
  if (!match) return;
  const [roundsWon, roundsLost] = match.score.split(" : ").map(Number);
  const totalRounds = roundsWon + roundsLost;
  const rounds = Array.from({ length: totalRounds }, (_, i) => {
    const won = Math.floor((i + 1) * roundsWon / totalRounds) > Math.floor(i * roundsWon / totalRounds);
    return `<span class="${won ? "round-won" : "round-lost"}" title="Vòng ${i + 1}: ${won ? "Thắng" : "Thua"}">${i + 1}</span>`;
  }).join("");
  activeSkin = null;
  openDialog(`<div class="match-dialog"><span class="eyebrow">CHI TIẾT TRẬN MẪU / XẾP HẠNG</span><h2 id="dialog-title">${match.map}<span class="heading-period">.</span></h2><div class="match-dialog-score"><span>${match.won ? "CHIẾN THẮNG" : "THẤT BẠI"}</span><strong>${match.score}</strong><span class="mono">${match.rr > 0 ? "+" : ""}${match.rr} RR</span></div><div class="stats-grid compact"><div><span class="eyebrow">ĐẶC VỤ</span><strong>${match.agent}</strong></div><div><span class="eyebrow">K / D / A</span><strong>${match.kda}</strong></div><div><span class="eyebrow">ACS</span><strong>${match.acs}</strong></div></div><h3 class="eyebrow">NHỊP ĐẤU / ${match.score.replace(" : ", "–")}</h3><div class="round-timeline">${rounds}</div><div class="scoreboard"><div class="mono scoreboard-head"><span>NGƯỜI CHƠI</span><span>K / D / A</span><span>ACS</span></div>${["KONA#DEV", "mizu#AP", "orbit#222", "aether#VN", "nori#555"].map((name, i) => `<div class="${i === 0 ? "current-player" : ""}"><span>${name}</span><span class="mono">${i === 0 ? match.kda : `${20-i} / ${14+i} / ${5+i}`}</span><span class="mono">${match.acs - i * 23}</span></div>`).join("")}</div><p class="disclaimer mono">BẢNG ĐIỂM MINH HỌA / KHÔNG PHẢI DỮ LIỆU TRẬN THẬT</p></div>`);
}
function handleAction(button: HTMLElement): void {
  const action = button.dataset.action;
  const id = button.dataset.id ?? "";
  if (action === "navigate") {
    const next = button.dataset.screen;
    if (next && Object.prototype.hasOwnProperty.call(TITLES, next)) navigate(next as Screen);
  } else if (action === "wishlist") {
    savedOnly = true; query = ""; weapon = "all"; navigate("collection");
  } else if (action === "inspect") {
    activeSkin = byId(id) ?? null; activeVariant = 0; activeLevel = 0; skinDialog();
  } else if (action === "save" && byId(id)) {
    saved = toggleSaved(saved, id); writeStorage(savedKey, [...saved]);
    if (preferences.notifications) toast(`${saved.has(id) ? "Đã lưu" : "Đã bỏ lưu"} ${byId(id)!.name}.`);
    document.querySelectorAll<HTMLElement>("[data-saved-count]").forEach((item) => { item.textContent = saved.size.toString().padStart(2, "0"); });
    const hadDialog = dialog.open;
    if (screen === "collection") renderResults();
    else renderScreen();
    if (hadDialog && activeSkin) { skinDialog(); dialog.querySelector<HTMLElement>(".inspector-save")?.focus(); }
    else document.querySelector<HTMLElement>(`button[data-action="save"][data-id="${id}"]`)?.focus({ preventScroll: true });
  } else if (action === "saved-filter") {
    savedOnly = !savedOnly; button.setAttribute("aria-pressed", String(savedOnly)); renderResults();
  } else if (action === "reset-filters") {
    query = ""; weapon = "all"; sort = "featured"; savedOnly = false; renderScreen(); document.querySelector<HTMLInputElement>("#skin-search")?.focus();
  } else if (action === "reveal" || action === "reveal-all") {
    revealed = action === "reveal-all" ? new Set(NIGHT_IDS6) : new Set([...revealed, id]); renderScreen();
    toast(action === "reveal-all" ? "Đã mở đủ sáu ưu đãi mẫu." : "Một ưu đãi mới đã được mở.");
    document.querySelector<HTMLElement>(action === "reveal" ? `button[data-action="inspect"][data-id="${id}"]` : ".night-art")?.focus({ preventScroll: true });
  } else if (action === "profile-tab") {
    profileTab = button.dataset.tab === "loadout" ? "loadout" : "overview"; renderScreen(); document.querySelector<HTMLElement>(`#tab-${profileTab}`)?.focus({ preventScroll: true });
  } else if (action === "equip-demo" && byId(id)) {
    equipped = id; renderScreen(); toast(`Đã chọn ${byId(id)!.name} cho hồ sơ mẫu.`); document.querySelector<HTMLElement>(`button[data-action="equip-demo"][data-id="${id}"]`)?.focus({ preventScroll: true });
  } else if (action === "history") navigate("history");
  else if (action === "match") matchDialog(Number(button.dataset.match));
  else if (action === "close") dialog.close();
  else if (action === "variant" || action === "level") {
    const index = Number(button.dataset.index);
    if (action === "variant") activeVariant = index; else activeLevel = index;
    skinDialog(); dialog.querySelector<HTMLElement>(`[data-action="${action}"][data-index="${index}"]`)?.focus();
  } else if (action === "toggle-motion" || action === "toggle-notifications") {
    const key = action === "toggle-motion" ? "quietMotion" : "notifications";
    preferences = { ...preferences, [key]: !preferences[key] }; writeStorage(preferenceKey, preferences); applyTheme();
    button.setAttribute("aria-checked", String(preferences[key]));
  } else if (action === "account") {
    activeSkin = null;
    openDialog(`<div class="simple-dialog"><span class="eyebrow">KHÔNG GIAN MẪU</span><h2 id="dialog-title">XIN CHÀO, KONA<span class="heading-period">.</span></h2><p>Bạn đang xem giao diện với hồ sơ KONA#DEV, cấp 247, khu vực Châu Á. Số dư, ưu đãi và trận đấu đều là dữ liệu minh họa.</p><div class="demo-account"><span class="avatar">K</span><span><strong>KONA#DEV</strong><small>DIAMOND 1 / CHÂU Á</small></span>${icon("check", 22)}</div><p>Demo không đọc tài khoản đã lưu trong VShop và không yêu cầu mật khẩu hay Riot token.</p><button class="button primary" data-action="close">Tiếp tục khám phá ${icon("arrow", 17)}</button></div>`);
  } else if (action === "about") {
    activeSkin = null;
    openDialog(`<div class="simple-dialog"><span class="eyebrow">DESIGN EXPLORATION / 2026</span><h2 id="dialog-title">VSHOP SIGNAL<span class="heading-period">.</span></h2><p>Nền mực. Chữ ngà. Cam tín hiệu. Một hệ thống giao diện lấy cảm hứng từ typography và những bản vẽ kỹ thuật trong P(doom), chuyển thành không gian xem và sưu tập skin.</p><p>Đây là bản thử nghiệm web tương tác. Theme chưa được đưa vào bản native. Artwork VALORANT thuộc Riot Games; font được cung cấp theo SIL Open Font License.</p><a class="button secondary" href="https://github.com/mexicat/pdoom-video" target="_blank" rel="noreferrer">Xem repo tham chiếu ${icon("arrowUp", 17)}</a></div>`);
  }
}
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-action]") : null;
  if (target && !target.hasAttribute("disabled")) handleAction(target);
});
document.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.id === "skin-search") { query = event.target.value; renderResults(); }
});
document.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLSelectElement)) return;
  if (event.target.id === "weapon-filter") weapon = event.target.value;
  if (event.target.id === "sort-filter" && ["featured", "price-asc", "name"].includes(event.target.value)) sort = event.target.value as typeof sort;
  renderResults();
});
document.addEventListener("error", (event) => {
  if (event.target instanceof HTMLImageElement && event.target.hasAttribute("data-art")) {
    event.target.hidden = true;
    const frame = event.target.closest(".art-frame");
    frame?.classList.add("missing-art");
    const fallback = frame?.querySelector<HTMLElement>(".art-fallback");
    if (fallback) fallback.hidden = false;
  }
}, true);
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  activeSkin = null;
  (returnFocus?.isConnected ? returnFocus : (returnSelector ? document.querySelector<HTMLElement>(returnSelector) : null) ?? document.querySelector<HTMLElement>("#content"))?.focus({ preventScroll: true });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Tab" && dialog.open) {
    const controls = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]')]
      .filter((control) => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    const outside = !dialog.contains(document.activeElement);
    if (event.shiftKey && (document.activeElement === first || outside)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || outside)) { event.preventDefault(); first?.focus(); }
  }
  if (event.key === "/" && !dialog.open && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLSelectElement)) {
    event.preventDefault(); if (screen !== "collection") navigate("collection"); document.querySelector<HTMLInputElement>("#skin-search")?.focus();
  }
  if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && event.target instanceof HTMLElement && event.target.getAttribute("role") === "tab") {
    event.preventDefault(); profileTab = profileTab === "overview" ? "loadout" : "overview"; renderScreen(); document.querySelector<HTMLElement>(`#tab-${profileTab}`)?.focus();
  }
});
window.addEventListener("hashchange", () => {
  const next = window.location.hash.slice(1);
  if (Object.prototype.hasOwnProperty.call(TITLES, next)) navigate(next as Screen, false);
});
window.addEventListener("pagehide", () => { if (toastTimer) clearTimeout(toastTimer); if (clockTimer) clearInterval(clockTimer); });
window.addEventListener("pageshow", () => { if (clockTimer) clearInterval(clockTimer); updateClock(); clockTimer = setInterval(updateClock, 1000); });
const initialScreen = window.location.hash.slice(1);
if (Object.prototype.hasOwnProperty.call(TITLES, initialScreen)) screen = initialScreen as Screen;
if (!initialScreen) window.history.replaceState(null, "", `#${screen}`);
applyTheme();
render();
clockTimer = setInterval(updateClock, 1000);
