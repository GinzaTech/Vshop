import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue, resolveThemeValue } from "~/constants/ThemeValues";
// ===== Import thư viện =====
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { CachedImage as Image } from "~/components/CachedImage";
import { useTranslation } from "~/hooks/useAppTranslation";

import AppIcon from "~/components/ui/AppIcon";
import type { AppIconName } from "~/components/ui/app-icon-registry";
import { useContractsScreenData } from "~/hooks/useContractsScreenData";
import { getAgent } from "~/utils/valorant-assets";
import GlassCard from "~/components/ui/GlassCard";
import { FLAT_CARD_STYLE } from "~/components/ui/LiquidGlassSurface";
import { RADIUS } from "~/constants/DesignSystem";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";

// ContractEntry: kiểu dữ liệu cho một contract của người dùng
type ContractEntry = {
  ContractDefinitionID: string;
  ProgressionLevelReached: number;          // Cấp độ đã đạt
  ProgressionTowardsNextLevel: number;      // XP cần cho cấp tiếp theo
  ContractProgression: { TotalProgressionEarned: number; }; // Tổng XP đã kiếm
};

type ContractMission = ContractsResponse["Missions"][number];
type ContractType = "battlepass" | "eventpass" | "agent_contract";

const CONTRACT_ICON_BY_TYPE = {
  battlepass: "contract",
  eventpass: "season",
  agent_contract: "account",
} as const satisfies Record<ContractType, AppIconName>;

// Tiền tố ID để phân biệt battle pass và event pass
const BATTLEPASS_CONTRACT_PREFIX = "79cf2ea0-";
const EVENTPASS_CONTRACT_PREFIXES = ["c3a4c9e0-"];

// isBattlePass: kiểm tra contract có phải battle pass không
function isBattlePass(id: string) { return id.startsWith(BATTLEPASS_CONTRACT_PREFIX); }

// isEventPass: kiểm tra contract có phải event pass không
function isEventPass(id: string) { return EVENTPASS_CONTRACT_PREFIXES.some((p) => id.startsWith(p)); }

// formatNumber: định dạng số với dấu phân cách hàng nghìn (VD: 1,234)
function formatNumber(value: number) { return new Intl.NumberFormat().format(Math.max(0, Math.floor(value || 0))); }

/**
 * ContractsScreen – Hiển thị danh sách contracts của người dùng: battle pass,
 * event pass, agent contract và missions hiện tại.
 *
 * State:
 * - contracts: dữ liệu từ API Riot (getContracts) — tiến độ, cấp, missions.
 * - contractDefinitions: định nghĩa contracts từ valorant-api.com
 *   (getPublicContracts) — dùng tra tên/icon và liên kết agent.
 * - loading: đang tải lần đầu.
 *
 * useContractsScreenData: tải song song, chỉ nhận request thuộc phiên hiện tại.
 * Lỗi một nguồn giữ dữ liệu tốt đang hiển thị của cùng phiên.
 *
 * @returns {JSX.Element} Màn hình contracts.
 */
export default function ContractsScreen() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();                                  // Hook dịch thuật
  const agents = getAgent().agents || [];                           // Danh sách agent
  const { contracts, contractDefinitions, loading, reload, session } = useContractsScreenData();
  const { refreshing, onRefresh } = useAsyncRefresh(reload, session);

  // getAgentForContract: tìm agent liên kết với contract (dựa vào relationUuid)
  const getAgentForContract = (contractId: string) => {
    const definition = contractDefinitions.find((item) => item.uuid === contractId);
    const relationUuid = definition?.content?.relationUuid;
    return agents.find((agent) => agent.uuid === contractId || (relationUuid && agent.uuid === relationUuid));
  };

  // getContractDefinition: tìm definition của contract theo ID
  const getContractDefinition = (contractId: string) => contractDefinitions.find((item) => item.uuid === contractId);

  // Phân loại contracts
  const contractsList = contracts?.Contracts ?? [];                                        // Tất cả contracts
  const battlePass = contractsList.find((c) => isBattlePass(c.ContractDefinitionID));      // Battle pass
  const eventPasses = contractsList.filter((c) => isEventPass(c.ContractDefinitionID));    // Event pass
  const agentContracts = contractsList.filter(                                            // Agent contracts
    (c) => !isBattlePass(c.ContractDefinitionID) && !isEventPass(c.ContractDefinitionID)
  );
  const missionList = contracts?.Missions ?? [];            // Danh sách nhiệm vụ
  const activeSpecial = contracts?.ActiveSpecialContract;   // Contract đặc biệt đang active

  // renderContractCard: render một contract card (battle pass / event pass / agent contract)
  // Hiển thị: icon/portrait, tên, cấp độ, badge active, thanh XP, progress text
  const renderContractCard = (
    contract: ContractEntry,
    type: ContractType
  ) => {
    const agent = type === "agent_contract" ? getAgentForContract(contract.ContractDefinitionID) : null;
    const definition = getContractDefinition(contract.ContractDefinitionID);
    const isActive = contract.ContractDefinitionID === activeSpecial;                     // Contract đang active?
    const nextLevelCost = contract.ProgressionTowardsNextLevel > 0 ? contract.ProgressionTowardsNextLevel : 0;
    const progressPercent = nextLevelCost > 0
      ? Math.min(100, (contract.ContractProgression.TotalProgressionEarned / nextLevelCost) * 100)
      : 0;
    const title = agent?.displayName || definition?.displayName ||
      (type === "battlepass" ? t("contracts_page.battlepass") : type === "eventpass" ? t("contracts_page.eventpass") : t("contracts_page.agent_contract"));
    const iconName: AppIconName = CONTRACT_ICON_BY_TYPE[type];
    const portrait = agent?.fullPortraitV2 || agent?.fullPortrait || agent?.bustPortrait || definition?.displayIcon || agent?.displayIcon;

    return (
      <GlassCard variant="flat" key={contract.ContractDefinitionID} style={[themedStyles.contractCard, isActive && themedStyles.contractCardActive]}>
        <View style={themedStyles.contractHeader}>
          {/* Ảnh/icon của contract */}
          <View style={themedStyles.contractVisual}>
            {portrait ? (
              <Image cacheId={`contract:${contract.ContractDefinitionID}:portrait`} source={{ uri: portrait }} style={themedStyles.contractImage} contentFit="contain" />
            ) : (
              <AppIcon name={iconName} size={34} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
            )}
          </View>
          {/* Thông tin chính */}
          <View style={themedStyles.contractMain}>
            <View style={themedStyles.contractTitleRow}>
              <View style={themedStyles.contractTypeIcon}><AppIcon name={iconName} size={15} color={designTheme.COLORS.PURE_WHITE} decorative /></View>
              <Text style={themedStyles.contractName} numberOfLines={1}>{title}</Text>
            </View>
            {/* Badge cấp độ + active */}
            <View style={themedStyles.contractMetaRow}>
              <View style={themedStyles.levelBadge}>
                <AppIcon name="upgrade" size={13} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
                <Text style={themedStyles.levelBadgeText}>Lv. {contract.ProgressionLevelReached}</Text>
              </View>
              {isActive ? (
                <View style={themedStyles.activeBadge}>
                  <AppIcon name="check" size={12} color={designTheme.COLORS.PURE_WHITE} decorative />
                  <Text style={themedStyles.activeBadgeText}>{t("contracts_page.activated")}</Text>
                </View>
              ) : null}
            </View>
            {/* Thanh XP */}
            <View style={themedStyles.xpBar}><View style={[themedStyles.xpBarFill, { width: `${progressPercent}%` }]} /></View>
            <Text style={themedStyles.xpText} numberOfLines={1}>
              {t("contracts_page.xp_progress", {
                current: formatNumber(contract.ContractProgression.TotalProgressionEarned),
                next: nextLevelCost ? formatNumber(nextLevelCost) : "---",
              })}
            </Text>
          </View>
        </View>
      </GlassCard>
    );
  };

  // renderMission: render một mission row (icon, ID, progress bar, complete badge)
  const renderMission = (mission: ContractMission) => {
    const target = Object.values(mission.Objectives)[0] as number | undefined; // Mục tiêu cần đạt
    const current = 0;                                                          // Tiến độ hiện tại (luôn 0 - chưa tracking)
    const isComplete = mission.Complete;                                        // Đã hoàn thành?

    return (
      <View key={mission.ID} style={themedStyles.missionRow}>
        <View style={themedStyles.missionIcon}>
          <AppIcon name={isComplete ? "completed" : "incomplete"} size={18} color={isComplete ? designTheme.COLORS.SUCCESS : designTheme.COLORS.TEXT_PRIMARY} decorative />
        </View>
        <View style={themedStyles.missionInfo}>
          <Text style={themedStyles.missionId} numberOfLines={1}>{mission.ID.substring(0, 8)}...</Text>
          {isComplete ? (
            <Text style={themedStyles.missionComplete}>{t("contracts_page.mission_complete")}</Text>
          ) : target ? (
            <Text style={themedStyles.missionProgress}>{t("contracts_page.mission_progress", { current, target })}</Text>
          ) : null}
        </View>
        {isComplete ? (
          <AppIcon name="completed" size={20} color={designTheme.COLORS.SUCCESS} decorative />
        ) : (
          <View style={themedStyles.missionBarWrap}><View style={[themedStyles.missionBarFill, { width: target && target > 0 ? `${(current / target) * 100}%` : "0%" }]} /></View>
        )}
      </View>
    );
  };

  // Nếu đang tải → hiển thị spinner loading
  if (loading) {
    return (
      <View style={themedStyles.centered}>
        <ActivityIndicator animating color={designTheme.COLORS.ACCENT} size="large" />
        <Text style={themedStyles.loadingText}>{t("contracts_page.loading")}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={themedStyles.screen}
      contentContainerStyle={themedStyles.content}
      refreshControl={
        <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      alwaysBounceVertical
      showsVerticalScrollIndicator={false}
    >
      {/* Hero header: icon passport + tiêu đề */}
      <View style={themedStyles.hero}>
        <View style={themedStyles.heroIcon}><AppIcon name="contract" size={26} color={designTheme.COLORS.PURE_WHITE} decorative /></View>
        <View style={themedStyles.heroCopy}>
          <Text style={themedStyles.title}>{t("contracts_page.title")}</Text>
          <Text style={themedStyles.subtitle}>{t("contracts_page.subtitle")}</Text>
        </View>
      </View>

      {/* Thống kê: số agent contracts + số missions */}
      <View style={themedStyles.statsRow}>
        <View style={themedStyles.statCard}>
          <AppIcon name="account" size={18} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
          <Text style={themedStyles.statValue}>{agentContracts.length}</Text>
          <Text style={themedStyles.statLabel}>{t("contracts_page.agent_contracts_title")}</Text>
        </View>
        <View style={themedStyles.statCard}>
          <AppIcon name="mission" size={18} color={designTheme.COLORS.TEXT_PRIMARY} decorative />
          <Text style={themedStyles.statValue}>{missionList.length}</Text>
          <Text style={themedStyles.statLabel}>{t("contracts_page.missions_title")}</Text>
        </View>
      </View>

      {/* Battle pass card */}
      {battlePass && renderContractCard(battlePass, "battlepass")}
      {/* Event pass cards */}
      {eventPasses.map((ep) => renderContractCard(ep, "eventpass"))}

      {/* Agent contracts */}
      {agentContracts.length > 0 && (
        <>
          <Text style={themedStyles.sectionTitle}>{t("contracts_page.agent_contracts_title")}</Text>
          {agentContracts.map((ac) => renderContractCard(ac, "agent_contract"))}
        </>
      )}

      {/* Missions */}
      {missionList.length > 0 && (
        <>
          <Text style={themedStyles.sectionTitle}>{t("contracts_page.missions_title")}</Text>
          <GlassCard variant="flat" style={themedStyles.missionsCard}>{missionList.map(renderMission)}</GlassCard>
        </>
      )}

      {/* Empty state */}
      {contractsList.length === 0 && (
        <GlassCard variant="flat" style={themedStyles.emptyCard}>
          <Text style={themedStyles.emptyTitle}>{t("contracts_page.empty_title")}</Text>
          <Text style={themedStyles.emptySubtitle}>{t("contracts_page.empty_subtitle")}</Text>
        </GlassCard>
      )}
    </ScrollView>
  );
}

// ===== StyleSheet =====
const styles = createThemeValue((theme) => (StyleSheet.create({
  // Màn hình: nền tối
  screen: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND },
  // Nội dung: padding 20, bottom 140
  content: { padding: 20, paddingBottom: 32 },
  // Centered: canh giữa (dùng cho loading)
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.COLORS.BACKGROUND },
  loadingText: { marginTop: 12, color: theme.COLORS.TEXT_SECONDARY, fontSize: 14 },
  // Hero header: icon + chữ
  hero: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6, marginBottom: 18 },
  heroIcon: { width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: theme.COLORS.PURE_BLACK },
  heroCopy: { flex: 1, minWidth: 0 },
  title: { fontSize: 28, fontWeight: "800", color: theme.COLORS.TEXT_PRIMARY },
  subtitle: { marginTop: 6, fontSize: 15, lineHeight: 22, color: theme.COLORS.TEXT_SECONDARY },
  // Hàng thống kê: 2 card
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  statCard: { ...resolveThemeValue(FLAT_CARD_STYLE, theme.mode), flex: 1, minHeight: 84, borderRadius: 18, padding: 12, justifyContent: "center" },
  statValue: { marginTop: 7, color: theme.COLORS.TEXT_PRIMARY, fontSize: 20, fontWeight: "900" },
  statLabel: { marginTop: 2, color: theme.COLORS.TEXT_SECONDARY, fontSize: 11, fontWeight: "700" },
  // Tiêu đề section
  sectionTitle: { fontSize: 18, fontWeight: "800", color: theme.COLORS.TEXT_PRIMARY, marginBottom: 12, marginTop: 8 },
  // Card contract
  contractCard: { marginBottom: 12, padding: 0, overflow: "hidden" },
  contractCardActive: { borderColor: theme.COLORS.PURE_BLACK, borderWidth: 1 },
  contractHeader: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 116, padding: 12 },
  // Visual (ảnh/icon) của contract
  contractVisual: { width: 86, height: 92, borderRadius: 18, backgroundColor: theme.COLORS.SURFACE_MUTED, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 1, borderColor: theme.COLORS.BORDER },
  contractImage: { width: "120%", height: "120%" },
  contractMain: { flex: 1, minWidth: 0 },
  // Hàng tên contract
  contractTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  contractTypeIcon: { width: 28, height: 28, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: theme.COLORS.PURE_BLACK },
  contractName: { fontSize: 16, fontWeight: "900", color: theme.COLORS.TEXT_PRIMARY, flex: 1 },
  // Badge meta: level + active
  contractMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 },
  levelBadge: { minHeight: 27, borderRadius: RADIUS.chip, paddingHorizontal: 9, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: theme.COLORS.SURFACE_MUTED },
  levelBadgeText: { color: theme.COLORS.TEXT_PRIMARY, fontSize: 11, fontWeight: "800" },
  activeBadge: { minHeight: 27, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, borderRadius: RADIUS.chip, backgroundColor: theme.COLORS.SUCCESS },
  activeBadgeText: { fontSize: 11, fontWeight: "800", color: theme.COLORS.PURE_WHITE },
  // Thanh XP
  xpBar: { marginTop: 12, height: 8, borderRadius: 4, backgroundColor: theme.COLORS.SURFACE_MUTED, overflow: "hidden" },
  xpBarFill: { height: "100%", backgroundColor: theme.COLORS.VALORANT_RED, borderRadius: 4 },
  xpText: { marginTop: 7, fontSize: 11, color: theme.COLORS.TEXT_SECONDARY, fontWeight: "700" },
  // Card danh sách missions
  missionsCard: { padding: 8, marginBottom: 12 },
  // Hàng mission
  missionRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 14 },
  missionIcon: { width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: theme.COLORS.SURFACE_MUTED },
  missionInfo: { flex: 1, minWidth: 0 },
  missionId: { fontSize: 13, fontWeight: "800", color: theme.COLORS.TEXT_PRIMARY },
  missionComplete: { marginTop: 2, fontSize: 12, color: theme.COLORS.SUCCESS, fontWeight: "600" },
  missionProgress: { marginTop: 2, fontSize: 12, color: theme.COLORS.TEXT_SECONDARY },
  // Thanh progress mission
  missionBarWrap: { width: 80, height: 6, borderRadius: 3, backgroundColor: theme.COLORS.SURFACE_MUTED, overflow: "hidden" },
  missionBarFill: { height: "100%", backgroundColor: theme.COLORS.VALORANT_RED, borderRadius: 3 },
  // Empty state
  emptyCard: { padding: 24, alignItems: "center" },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.COLORS.TEXT_PRIMARY, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: theme.COLORS.TEXT_SECONDARY, textAlign: "center", lineHeight: 20 },
})));
