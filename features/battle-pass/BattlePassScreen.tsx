import { useThemeValue, useDesignSystem } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import React from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import EmptyStateCard from "~/components/ui/EmptyStateCard";
import GlassCard from "~/components/ui/GlassCard";
import PageIntro from "~/components/ui/PageIntro";
import ValorantButton from "~/components/ui/ValorantButton";
import { LAYOUT, SPACING, TYPOGRAPHY } from "~/constants/DesignSystem";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { hasRiotScreenSession } from "~/hooks/useRiotScreenSession";
import { selectBattlePasses, type BattlePassProgress } from "./model";
import { useBattlePassData } from "./useBattlePassData";

function BattlePassCard({ pass }: { pass: BattlePassProgress }) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const format = (value: number | null) => value === null ? t("battle_pass_page.unavailable_value") : new Intl.NumberFormat().format(value);
  return (
    <GlassCard variant="flat" style={themedStyles.card}>
      <Text accessibilityRole="header" style={themedStyles.cardTitle}>{pass.title || t("battle_pass_page.title")}</Text>
      {pass.active ? <Text style={themedStyles.active}>{t("battle_pass_page.active")}</Text> : null}
      <Text style={themedStyles.level}>{t("battle_pass_page.level", { value: format(pass.level) })}</Text>
      <Text style={themedStyles.metric}>{t("battle_pass_page.total_xp", { value: format(pass.earnedXp) })}</Text>
      <Text style={themedStyles.metric}>{t("battle_pass_page.next_level_xp", { value: format(pass.nextLevelXp) })}</Text>
    </GlassCard>
  );
}

export default function BattlePassScreen() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { contracts, definitions, seasons, failed, loading, reload, session } = useBattlePassData();
  const { refreshing, onRefresh } = useAsyncRefresh(reload, session);
  const hasSession = hasRiotScreenSession(session);
  const { passes, unresolvedCount } = selectBattlePasses(contracts, definitions ?? [], seasons ?? []);
  const unavailable = !hasSession || !contracts || !definitions || unresolvedCount > 0;
  const emptyKey = !hasSession ? "session_required" : failed ? "error" : unavailable ? "unavailable" : "empty";
  return (
    <FlatList
      testID="battle-pass-list"
      style={themedStyles.screen}
      contentContainerStyle={[themedStyles.content, { paddingBottom: insets.bottom + SPACING.xxl }]}
      data={passes}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <BattlePassCard pass={item} />}
      alwaysBounceVertical
      refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View style={themedStyles.header}>
          <PageIntro title={t("battle_pass_page.title")} subtitle={t("battle_pass_page.subtitle")} />
          {passes.length > 0 && (failed || unresolvedCount > 0) ? (
            <Text accessibilityRole="alert" style={themedStyles.notice}>{t(failed ? "battle_pass_page.refresh_error" : "battle_pass_page.metadata_incomplete")}</Text>
          ) : null}
          {hasSession && !loading ? <ValorantButton title={t("battle_pass_page.refresh")} variant="secondary" onPress={() => { void onRefresh(); }} loading={refreshing} /> : null}
        </View>
      }
      ListEmptyComponent={loading ? (
        <View style={themedStyles.loading} accessibilityLiveRegion="polite">
          <ActivityIndicator color={designTheme.COLORS.ACCENT} />
          <Text style={themedStyles.metric}>{t("battle_pass_page.loading")}</Text>
        </View>
      ) : (
        <EmptyStateCard variant="flat" title={t(`battle_pass_page.${emptyKey}_title`)} subtitle={t(`battle_pass_page.${emptyKey}_description`)} />
      )}
    />
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND },
  content: { flexGrow: 1, padding: LAYOUT.screenPadding },
  header: { gap: SPACING.md, marginBottom: SPACING.lg },
  card: { padding: SPACING.lg, marginBottom: SPACING.sm, gap: SPACING.xs },
  cardTitle: { fontSize: TYPOGRAPHY.titleSmall, fontWeight: "700", color: theme.COLORS.TEXT_PRIMARY },
  active: { fontSize: TYPOGRAPHY.bodySmall, color: theme.COLORS.TEXT_PRIMARY, fontWeight: "700" },
  level: { fontSize: TYPOGRAPHY.display, fontWeight: "800", color: theme.COLORS.TEXT_PRIMARY },
  metric: { fontSize: TYPOGRAPHY.bodySmall, color: theme.COLORS.TEXT_SECONDARY, lineHeight: 22 },
  notice: { fontSize: TYPOGRAPHY.bodySmall, color: theme.COLORS.TEXT_PRIMARY, lineHeight: 22 },
  loading: { padding: SPACING.xl, alignItems: "center", gap: SPACING.sm },
})));
