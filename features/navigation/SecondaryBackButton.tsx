import { SignalPress } from "~/components/ui/SignalPress";
import { StyleSheet } from "react-native";
import { useNavigation } from "expo-router";
import AppIcon from "~/components/ui/AppIcon";
import { useDesignSystem } from "~/hooks/useDesignSystem";
import { useTranslation } from "~/hooks/useAppTranslation";

export type SecondaryBackNavigation = {
  canGoBack: () => boolean;
  goBack: () => void;
  navigate: (name: "settings") => void;
};
export function goBackFromSecondary(navigation: SecondaryBackNavigation) {
  if (navigation.canGoBack()) navigation.goBack();
  else navigation.navigate("settings");
}

export function NavigationBackButton({ onPress, color: providedColor }: { onPress: () => void; color?: string }) {
  const { COLORS } = useDesignSystem();
  const color = providedColor ?? COLORS.TEXT_PRIMARY;
  const { t } = useTranslation();
  return <SignalPress testID="secondary-back" accessibilityRole="button" accessibilityLabel={t("back")}
    onPress={onPress} style={styles.button}>
    <AppIcon name="chevronLeft" size={24} color={color} decorative />
  </SignalPress>;
}

/** Header-less catalogue retains its own intro and uses the same Tab history contract. */
export function SecondaryBackButton() {
  const navigation = useNavigation();
  return <NavigationBackButton onPress={() => {
    if (navigation.isFocused()) goBackFromSecondary(navigation);
  }} />;
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
});
