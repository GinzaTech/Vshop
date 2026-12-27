import { SignalPress } from "~/components/ui/SignalPress";
import React, { useEffect, useState } from "react";
import { BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, RadioButton } from "react-native-paper";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "~/hooks/useAppTranslation";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { useUserStore } from "~/hooks/useUserStore";
import { RADIUS } from "~/constants/DesignSystem";
import { regions } from "~/utils/misc";
import { CachedImage } from "./CachedImage";
import AppIcon from "./ui/AppIcon";
import GlassCard from "./ui/GlassCard";
import LoginWebView from "./LoginWebView";

type AuthProps = {
  title: string;
  subtitle: string;
  backLabel: string;
  onBack?: () => void;
  expectedAccountId?: string;
};

// The root already consumes the top inset. Android uses adjustResize.
// Keep the WebView mounted across keyboard and viewport changes.
export function PhoneSignIn({ title, subtitle, backLabel, onBack, expectedAccountId }: AuthProps) {
  const { COLORS } = useDesignSystem();
  const { bottom, top } = useSafeAreaInsets();
  const [areaHeight, setAreaHeight] = useState(0);
  const compact = areaHeight - bottom < 760;
  return (
    <KeyboardAvoidingView style={[styles.page, { backgroundColor: COLORS.BACKGROUND }]}
      behavior="padding" keyboardVerticalOffset={top}>
      <View testID="phone-login-area" onLayout={({ nativeEvent }) => setAreaHeight(nativeEvent.layout.height)}
        style={[styles.page, { paddingBottom: areaHeight < 550 ? 0 : Math.max(8, bottom) }]}>
        <View style={styles.header}>
          {onBack && <SignalPress accessibilityRole="button" accessibilityLabel={backLabel}
            onPress={onBack} style={[styles.back, { backgroundColor: COLORS.SURFACE_MUTED }]}>
            <AppIcon name="back" size={20} color={COLORS.TEXT_PRIMARY} decorative />
          </SignalPress>}
          <Text accessibilityRole="header" numberOfLines={compact ? 1 : 2}
            style={[styles.headerTitle, { color: COLORS.TEXT_PRIMARY }]}>{title}</Text>
        </View>
        {!compact && <Text style={[styles.description, { color: COLORS.TEXT_SECONDARY }]}>{subtitle}</Text>}
        <GlassCard variant="flat" style={styles.login} contentStyle={styles.loginInner}>
          <LoginWebView minHeight={0} expectedAccountId={expectedAccountId} />
        </GlassCard>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function PhoneSetup() {
  const { t } = useTranslation();
  const { COLORS } = useDesignSystem();
  const insets = useSafeAreaInsets();
  const user = useUserStore(state => state.user);
  const setUser = useUserStore(state => state.setUser);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!step) return;
    const handler = BackHandler.addEventListener("hardwareBackPress", () => {
      setStep(step - 1);
      return true;
    });
    return () => handler.remove();
  }, [step]);
  if (step === 2 && user.region) {
    return <PhoneSignIn title={t("signin")} subtitle={t("signin_info")} backLabel={t("back")} onBack={() => setStep(1)} />;
  }
  const disabled = step === 1 && !user.region;
  return <View style={[styles.page, { backgroundColor: COLORS.BACKGROUND }]}>
    <ScrollView key={step} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <GlassCard variant="flat" style={{ flexShrink: 0 }} contentStyle={styles.intro}>
        {step === 0 && <CachedImage source={require("~/assets/generated/production/startup/vshop-app-icon-v1.png")}
          contentFit="contain" style={styles.mark} accessible={false} />}
        <Text accessibilityRole="header" style={[styles.title, { color: COLORS.TEXT_PRIMARY }]}>
          {t(step === 0 ? "welcome" : "region")}
        </Text>
        <Text style={[styles.hint, { color: COLORS.TEXT_SECONDARY }]}>{t(step === 0 ? "promotional" : "region_info")}</Text>
        {step === 1 && <RadioButton.Group value={user.region} onValueChange={value => {
          setUser({ ...user, region: value });
          void AsyncStorage.setItem("region", value);
        }}>
          {regions.map(region => {
            const selected = user.region === region;
            return <RadioButton.Item key={region} value={region}
              label={t(`regions.${region}`) + " (" + region.toUpperCase() + ")"}
              style={[styles.region, { backgroundColor: selected ? COLORS.SELECTED : COLORS.SURFACE_MUTED }]}
              color={COLORS.SIGNAL_TEXT} uncheckedColor={COLORS.TEXT_SECONDARY}
              labelStyle={{ color: selected ? COLORS.ON_SELECTED : COLORS.TEXT_PRIMARY }} />;
          })}
        </RadioButton.Group>}
      </GlassCard>
    </ScrollView>
    <View style={[styles.actions, { paddingBottom: Math.max(12, insets.bottom + 8) }]}>
      {step === 1 && <Button mode="outlined" onPress={() => setStep(0)} textColor={COLORS.TEXT_PRIMARY}
        style={styles.button} contentStyle={styles.buttonContent}>{t("back")}</Button>}
      <Button mode="contained" disabled={disabled} onPress={() => { if (!disabled) setStep(step + 1); }}
        style={[styles.button, { backgroundColor: disabled ? COLORS.SURFACE_MUTED : COLORS.SIGNAL }]}
        contentStyle={styles.buttonContent} labelStyle={{ color: disabled ? COLORS.TEXT_SECONDARY : COLORS.ON_SIGNAL, fontWeight: "700" }}>
        {t("next")}
      </Button>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: 0 },
  body: { flexGrow: 1, justifyContent: "center", padding: 18 },
  intro: { padding: 20, gap: 12 },
  mark: { width: 84, height: 84, borderRadius: RADIUS.xl, marginBottom: 10 },
  title: { fontSize: 28, fontWeight: "800" },
  hint: { fontSize: 16, lineHeight: 23 },
  region: { marginTop: 6, borderRadius: RADIUS.md, minHeight: 48 },
  actions: { paddingHorizontal: 18, paddingTop: 8, flexDirection: "row", gap: 10 },
  button: { flex: 1, borderRadius: RADIUS.button },
  buttonContent: { minHeight: 50 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 6, minHeight: 52 },
  back: { height: 44, width: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: "700" },
  description: { marginHorizontal: 16, marginBottom: 12, fontSize: 14, lineHeight: 20 },
  login: { flex: 1, minHeight: 0, overflow: "hidden" },
  loginInner: { flex: 1, minHeight: 0, padding: 0 },
});
