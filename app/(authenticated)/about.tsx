import { SignalTouch } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📄 app/(authenticated)/about.tsx — Màn hình About / Debug
// Hiển thị thông tin tài khoản Riot, season hiện tại,
// và danh sách feature toggle từ Riot Client (có thể override local).

import React from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { useTranslation } from "~/hooks/useAppTranslation";

import {
  ABOUT_TOGGLES_STORAGE_KEY,
  useAboutScreenData,
  type ToggleOverrides,
} from "~/hooks/useAboutScreenData";
import { setStoredItem, removeStoredItem } from "~/utils/storage";
import { sanitizeErrorForLog } from "~/utils/log-redaction";
import GlassCard from "~/components/ui/GlassCard";
import AppIcon from "~/components/ui/AppIcon";
import { RADIUS } from "~/constants/DesignSystem";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";

/**
 * AboutScreen — Component hiển thị thông tin debug.
 *
 * State:
 * - playerInfo (state, PlayerInfoResponse | null): Thông tin người chơi từ Riot.
 * - riotConfig (state, RiotClientConfigResponse | null): Config client Riot.
 * - content (state, ContentResponse | null): Nội dung season, act, v.v.
 * - loading (state, boolean): Đang tải dữ liệu?
 * - toggleOverrides (state, ToggleOverrides): Các ghi đè feature flag.
 * - toggleOverrideKeys (useMemo, Set<string>): Set các key đang override.
 *
 * useAboutScreenData: Tải song song, chỉ nhận response thuộc request/phiên hiện tại:
 *   - getPlayerInfo: Thông tin tài khoản.
 *   - getRiotClientConfig: Feature flag từ Riot.
 *   - getContent: Season/Act hiện tại.
 *   - getStoredItem: Đọc override đã lưu từ storage.
 *
 * Hàm helper:
 * - getToggleValue: Lấy giá trị toggle (override hoặc default).
 * - handleToggleChange: Thay đổi override và lưu vào storage.
 * - handleResetToggles: Xóa toàn bộ override.
 *
 * @returns {JSX.Element} Màn hình About.
 */
export default function AboutScreen() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const { playerInfo, riotConfig, content, loading, toggleOverrides, setToggleOverrides, reload, session } = useAboutScreenData();
  // Keys nào đang có override (để hiển thị badge)
  const toggleOverrideKeys = React.useMemo(
    () => new Set(Object.keys(toggleOverrides)),
    [toggleOverrides]
  );

  const { refreshing, onRefresh } = useAsyncRefresh(reload, session);

  // ── Toggle helpers ───────────────────────────────────────────────────────
  const getToggleValue = (key: string, riotDefault: boolean): boolean =>
    key in toggleOverrides ? toggleOverrides[key] : riotDefault;

  const handleToggleChange = async (key: string, riotDefault: boolean, newVal: boolean) => {
    const next: ToggleOverrides = { ...toggleOverrides };
    if (newVal === riotDefault) {
      delete next[key]; // Nếu trả về mặc định → xóa override
    } else {
      next[key] = newVal;
    }
    setToggleOverrides(next);
    try {
      await setStoredItem(ABOUT_TOGGLES_STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      if (__DEV__) console.error("[about] Failed to save toggle overrides:", sanitizeErrorForLog(err));
    }
  };

  const handleResetToggles = () => {
    Alert.alert(t("about_page.reset_toggles_title"), t("about_page.reset_toggles_confirm"), [
      { text: t("about_page.cancel"), style: "cancel" },
      {
        text: t("about_page.reset_action"),
        style: "destructive",
        onPress: async () => {
          try {
            await removeStoredItem(ABOUT_TOGGLES_STORAGE_KEY);
            setToggleOverrides({});
          } catch (err) {
            if (__DEV__) console.error("[about] Failed to reset toggle overrides:", sanitizeErrorForLog(err));
          }
        },
      },
    ]);
  };

  // ── Render helpers ────────────────────────────────────────────────────────
  // renderInfoRow: một hàng label/value chỉ đọc (value selectable, 1 dòng)
  const renderInfoRow = (label: string, value: string) => (
    <View style={themedStyles.row}>
      <Text style={themedStyles.rowLabel}>{label}</Text>
      <Text style={themedStyles.rowValue} selectable numberOfLines={1}>
        {value}
      </Text>
    </View>
  );

  // renderBoolReadRow: hàng boolean, hiển thị Yes/No theo ngôn ngữ hiện tại
  const renderBoolReadRow = (label: string, value: boolean) =>
    renderInfoRow(label, value ? t("about_page.yes") : t("about_page.no"));

  /** Toggle switch row — interactive */
  const renderToggleRow = (key: string, riotDefault: boolean) => {
    const currentVal = getToggleValue(key, riotDefault);
    const isOverridden = toggleOverrideKeys.has(key);
    return (
      <View key={key} style={themedStyles.toggleRow}>
        <View style={themedStyles.toggleInfo}>
          <Text style={themedStyles.toggleKey} numberOfLines={1}>
            {key}
          </Text>
          {isOverridden && (
            <View style={themedStyles.overrideBadge}>
              <Text style={themedStyles.overrideBadgeText}>{t("about_page.overridden")}</Text>
            </View>
          )}
        </View>
        <Switch
          value={currentVal}
          onValueChange={(val) => handleToggleChange(key, riotDefault, val)}
          trackColor={{ false: designTheme.COLORS.SURFACE_MUTED, true: designTheme.COLORS.ACCENT }}
          thumbColor={Platform.OS === "android" ? designTheme.COLORS.PURE_WHITE : undefined}
        />
      </View>
    );
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={themedStyles.centered}>
        <ActivityIndicator animating color={designTheme.COLORS.ACCENT} size="large" />
        <Text style={themedStyles.loadingText}>{t("about_page.loading")}</Text>
      </View>
    );
  }

  // Act và Episode đang hoạt động trong content (nếu API trả về)
  const activeAct = content?.Seasons?.find((s) => s.Type === "act" && s.IsActive);
  const activeEpisode = content?.Seasons?.find((s) => s.Type === "episode" && s.IsActive);
  // Đang có ít nhất một feature toggle bị override cục bộ?
  const hasToggleOverrides = Object.keys(toggleOverrides).length > 0;

  const boolEntries = riotConfig
    ? (Object.entries(riotConfig) as [string, unknown][]).filter(
        ([, v]) => typeof v === "boolean"
      ).slice(0, 30) // Giới hạn 30 toggle để tránh quá tải UI
    : [];

  return (
    <ScrollView
      style={themedStyles.screen}
      contentContainerStyle={themedStyles.content}
      refreshControl={
        <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      alwaysBounceVertical
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── Hero ── */}
      <View style={themedStyles.hero}>
        <View style={themedStyles.heroIcon}>
          <AppIcon name="info" size={24} color={designTheme.COLORS.PURE_WHITE} decorative />
        </View>
        <View style={themedStyles.heroCopy}>
          <Text style={themedStyles.title}>{t("about_page.title")}</Text>
          <Text style={themedStyles.subtitle}>{t("about_page.subtitle")}</Text>
        </View>
      </View>

      {/* ── Thông tin tài khoản ── */}
      {playerInfo && (
        <>
          <Text style={themedStyles.sectionTitle}>{t("about_page.player_info_title")}</Text>
          <GlassCard variant="flat" style={themedStyles.card}>
            {renderInfoRow(
              t("about_page.profile"),
              `${playerInfo.acct.game_name}#${playerInfo.acct.tag_line}`
            )}
            {renderInfoRow("PUUID", playerInfo.sub)}
            {renderInfoRow(t("about_page.country"), playerInfo.country)}
            {renderInfoRow(t("about_page.language"), playerInfo.player_locale || "---")}
            {renderBoolReadRow(t("about_page.email_verified"), playerInfo.email_verified)}
            {renderBoolReadRow(t("about_page.phone_verified"), playerInfo.phone_number_verified)}
            {renderInfoRow(
              t("about_page.account_created"),
              playerInfo.acct.created_at
                ? new Date(playerInfo.acct.created_at).toLocaleDateString()
                : "---"
            )}
          </GlassCard>
        </>
      )}

      {/* ── Season hiện tại ── */}
      {(activeEpisode || activeAct) && (
        <>
          <Text style={themedStyles.sectionTitle}>{t("about_page.current_season_title")}</Text>
          <GlassCard variant="flat" style={themedStyles.card}>
            {activeEpisode && renderInfoRow(t("about_page.episode"), activeEpisode.Name)}
            {activeAct && renderInfoRow(t("about_page.act"), activeAct.Name)}
            {activeAct &&
              renderInfoRow(
                t("about_page.act_ends"),
                new Date(activeAct.EndTime).toLocaleDateString()
              )}
          </GlassCard>
        </>
      )}

      {/* ── Feature Toggles (interactive Switch) ── */}
      {riotConfig && boolEntries.length > 0 && (
        <>
          <View style={themedStyles.sectionHeaderRow}>
            <Text style={themedStyles.sectionTitle}>{t("about_page.feature_toggles")}</Text>
            {hasToggleOverrides && (
              <SignalTouch style={themedStyles.btnDanger} onPress={handleResetToggles}>
                <AppIcon name="history" size={14} color={designTheme.COLORS.WARNING} decorative />
                <Text style={themedStyles.btnDangerText}>{t("about_page.reset_action")}</Text>
              </SignalTouch>
            )}
          </View>

          {hasToggleOverrides && (
            <View style={themedStyles.overrideBanner}>
              <AppIcon name="info" size={14} color={designTheme.COLORS.ACCENT} decorative />
              <Text style={themedStyles.overrideBannerText}>
                {t("about_page.toggle_override_active", {
                  count: Object.keys(toggleOverrides).length,
                })}
              </Text>
            </View>
          )}

          <View style={themedStyles.configNote}>
            <AppIcon name="info" size={16} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
            <Text style={themedStyles.configNoteText}>
              {t("about_page.feature_toggles_note")}
            </Text>
          </View>

          <GlassCard variant="flat" style={themedStyles.card}>
            {boolEntries.map(([k, v]) => renderToggleRow(k, v as boolean))}
          </GlassCard>
        </>
      )}

      {/* Empty */}
      {!playerInfo && !riotConfig && !content && (
        <GlassCard variant="flat" style={themedStyles.emptyCard}>
          <Text style={themedStyles.emptyText}>{t("about_page.loading")}</Text>
        </GlassCard>
      )}
    </ScrollView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = createThemeValue((theme) => (StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND },
  content: { padding: 20, paddingBottom: 32 },

  // Loading
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  loadingText: { marginTop: 12, color: theme.COLORS.TEXT_SECONDARY, fontSize: 14 },

  // Hero
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 6,
    marginBottom: 18,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.COLORS.PURE_BLACK,
  },
  heroCopy: { flex: 1, minWidth: 0 },
  title: { fontSize: 28, fontWeight: "800", color: theme.COLORS.TEXT_PRIMARY },
  subtitle: { marginTop: 6, fontSize: 15, lineHeight: 22, color: theme.COLORS.TEXT_SECONDARY },

  // Section header
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 12,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.COLORS.TEXT_PRIMARY,
    flexShrink: 1,
  },
  rowActions: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 },

  // Nút danger (reset)
  btnDanger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.chip,
    backgroundColor: theme.COLORS.WARNING_SURFACE,
    borderWidth: 1,
    borderColor: theme.COLORS.WARNING_BORDER,
  },
  btnDangerText: { fontSize: 13, fontWeight: "600", color: theme.COLORS.WARNING },

  // Banner thông báo override
  overrideBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(104,112,118,0.08)",
    borderRadius: RADIUS.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  overrideBannerText: { fontSize: 12, color: theme.COLORS.ACCENT, flex: 1 },

  card: { padding: 14, marginBottom: 12 },

  // Row info (read-only)
  row: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: theme.COLORS.BORDER,
    gap: 4,
  },
  rowLabelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  rowLabel: { fontSize: 12, fontWeight: "600", color: theme.COLORS.TEXT_SECONDARY },
  rowValue: { fontSize: 13, fontWeight: "700", color: theme.COLORS.TEXT_PRIMARY },
  rowValueOverride: { color: theme.COLORS.ACCENT },
  overrideBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.chip,
    backgroundColor: "rgba(104,112,118,0.12)",
  },
  overrideBadgeText: { fontSize: 10, fontWeight: "700", color: theme.COLORS.ACCENT },

  // Row toggle (interactive)
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.COLORS.BORDER,
  },
  toggleInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },
  toggleKey: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.COLORS.TEXT_PRIMARY,
    flexShrink: 1,
  },
  configNote: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 16,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
    marginBottom: 10,
  },
  configNoteText: {
    flex: 1,
    color: theme.COLORS.TEXT_SECONDARY,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },

  emptyCard: { padding: 24, alignItems: "center" },
  emptyText: { fontSize: 14, color: theme.COLORS.TEXT_SECONDARY },
})));
