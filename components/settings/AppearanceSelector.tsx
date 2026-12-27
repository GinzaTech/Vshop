import { SignalPress } from "~/components/ui/SignalPress";
import { useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { useThemeStore } from "~/hooks/useThemeStore";
import { useTranslation } from "~/hooks/useAppTranslation";
import { DESIGN_THEMES, RADIUS, SPACING, type ThemeMode } from "~/constants/DesignSystem";
import AppIcon from "~/components/ui/AppIcon";

/** Same selector in Settings and the isolated render fixture. No account writes. */
export default function AppearanceSelector() {
  const { t } = useTranslation();
  const { COLORS } = useDesignSystem();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const failed = useThemeStore((state) => state.persistenceError);
  const [focused, setFocused] = useState<ThemeMode | null>(null);
  const choices = useRef<Record<ThemeMode, View | null>>({ light: null, dark: null });
  return <View style={styles.section}>
    <Text accessibilityRole="header" style={[styles.title, { color: COLORS.TEXT_PRIMARY }]}>{t("appearance.title")}</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel={t("appearance.title")} style={styles.options}>
      {(["light", "dark"] as const).map((option: ThemeMode) => {
        const palette = DESIGN_THEMES[option].COLORS;
        const selected = mode === option;
        const keyboard = Platform.OS === "web" ? { onKeyDown: (event: { key: string; preventDefault: () => void }) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault(); void setMode(option);
          } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const next = event.key === "Home" ? "light" : event.key === "End" ? "dark" : option === "light" ? "dark" : "light";
            void setMode(next); choices.current[next]?.focus();
          }
        } } : {};
        return <SignalPress {...keyboard} key={option} testID={`theme-${option}`} accessibilityRole="radio"
          ref={(node) => { choices.current[option] = node; }}
          onFocus={() => setFocused(option)} onBlur={() => setFocused(null)}
          accessibilityLabel={t(`appearance.${option}`)} accessibilityState={{ checked: selected }}
          onPress={() => { void setMode(option); }}
          style={({ pressed }) => [styles.option, { backgroundColor: palette.BACKGROUND,
            borderColor: selected ? COLORS.SIGNAL_TEXT : COLORS.BORDER_STRONG, opacity: pressed ? 0.85 : 1 },
            Platform.OS === "web" && focused === option && { outlineStyle: "solid", outlineWidth: 2, outlineOffset: 3, outlineColor: COLORS.SIGNAL_TEXT }]}>
          <View style={styles.optionHeader}>
            <Text style={[styles.label, { color: palette.TEXT_PRIMARY }]}>{t(`appearance.${option}`)}</Text>
            {selected ? <AppIcon name="check" size={18} color={palette.SIGNAL_TEXT} decorative /> : <View style={{ width: 18, height: 18 }} />}
          </View>
          {Platform.OS === "web" && <View accessible={false} style={[styles.sample, { backgroundColor: palette.SURFACE, borderColor: palette.BORDER }]}>
            <View style={[styles.sampleLine, { backgroundColor: palette.TEXT_PRIMARY }]} />
            <View style={[styles.sampleLine, { width: "46%", backgroundColor: palette.TEXT_SECONDARY }]} />
            <View style={[styles.sampleAccent, { backgroundColor: palette.SIGNAL }]} />
          </View>}
        </SignalPress>;
      })}
    </View>
    {failed && <View>
      <Text accessibilityRole="alert" style={[styles.message, { color: COLORS.WARNING }]}>{t("appearance.save_failed")}</Text>
      <SignalPress accessibilityRole="button" onPress={() => { void setMode(mode); }} style={styles.retry}>
        <Text style={{ color: COLORS.SIGNAL_TEXT, fontWeight: "700" }}>{t("appearance.retry")}</Text>
      </SignalPress>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  section: { marginBottom: SPACING.xl },
  title: { fontSize: 18, fontWeight: "700", marginBottom: SPACING.sm },
  options: { flexDirection: "row", gap: SPACING.sm },
  option: { flex: 1, justifyContent: "center", minHeight: Platform.OS === "web" ? 112 : 46, padding: SPACING.sm, borderWidth: 2, borderRadius: RADIUS.card },
  optionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.xs },
  label: { flexShrink: 1, fontSize: 15, fontWeight: "700" },
  sample: { borderRadius: RADIUS.sm, height: 45, marginTop: SPACING.sm, borderWidth: 1, padding: SPACING.xs },
  sampleLine: { borderRadius: RADIUS.sm, height: 3, width: "65%", marginBottom: 5 },
  sampleAccent: { borderRadius: RADIUS.sm, position: "absolute", right: 8, bottom: 8, width: 16, height: 6 },
  message: { marginTop: SPACING.xs, fontSize: 13, lineHeight: 20 },
  retry: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingHorizontal: SPACING.xs },
});
