import SignalTab from "~/components/ui/SignalTab";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
// ===== ProfileSegmentedControl.tsx – Thanh segment dùng chung của Profile =====
// Hai lớp segment chồng nhau: tab chính (loadout/skins/collection) và tab
// dashboard stats (overview/details). Chỉ nền/chuyển động điều khiển từ
// ProfileScreen (animated styles); component này thuần hiển thị.

import React from "react";
import { type LayoutChangeEvent, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTranslation } from "~/hooks/useAppTranslation";


import { styles } from "~/features/profile/profile-screen.styles";
import type { TabKey } from "~/components/GalleryProfile";
import {
  type ProfileDashboardTab,
  useProfileDashboardTabStore,
} from "~/features/profile/useProfileDashboardTabStore";

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>["style"];
type AnimatedTextStyle = React.ComponentProps<typeof Animated.Text>["style"];

/** Screen-owned tab callbacks and animation styles for both segment layers. */
interface ProfileSegmentedControlProps {
  activeTab: TabKey;
  collectionSegmentLabelAnimatedStyle: AnimatedTextStyle;
  handleSegmentContainerLayout: (event: LayoutChangeEvent) => void;
  handleStatsDashboardTabChange: (tab: ProfileDashboardTab) => void;
  handleTabChange: (tab: TabKey) => void;
  loadoutSegmentLabelAnimatedStyle: AnimatedTextStyle;
  profileNavContentMode: "profile" | "stats";
  profileSegmentLayerAnimatedStyle: AnimatedViewStyle;
  segmentIndicatorAnimatedStyle: AnimatedViewStyle;
  skinsSegmentLabelAnimatedStyle: AnimatedTextStyle;
  statsSegmentLayerAnimatedStyle: AnimatedViewStyle;
  tabItems: { value: TabKey; label: string }[];
}

export function ProfileSegmentedControl({
  activeTab,
  collectionSegmentLabelAnimatedStyle,
  handleSegmentContainerLayout,
  handleStatsDashboardTabChange,
  handleTabChange,
  loadoutSegmentLabelAnimatedStyle,
  profileNavContentMode,
  profileSegmentLayerAnimatedStyle,
  segmentIndicatorAnimatedStyle,
  skinsSegmentLabelAnimatedStyle,
  statsSegmentLayerAnimatedStyle,
  tabItems,
}: ProfileSegmentedControlProps) {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const statsDashboardTab = useProfileDashboardTabStore(
    (state) => state.activeTab
  );

  return (
      <View
          onLayout={handleSegmentContainerLayout}
          style={themedStyles.segmentContainer}
      >
        <Animated.View
            pointerEvents="none"
            style={[
              themedStyles.segmentIndicator,
              segmentIndicatorAnimatedStyle,
            ]}
        />
        <Animated.View
            accessibilityLabel={t("profile_page.stats.navigation")}
            accessibilityRole="tablist"
            pointerEvents={profileNavContentMode === "profile" ? "auto" : "none"}
            accessibilityElementsHidden={profileNavContentMode !== "profile"}
            importantForAccessibility={
              profileNavContentMode === "profile"
                  ? "auto"
                  : "no-hide-descendants"
            }
            style={[themedStyles.segmentLayer, profileSegmentLayerAnimatedStyle]}
        >
          {tabItems.map((tab, index) => {
            const active = activeTab === tab.value;
            return (
                <SignalTab key={tab.value}>
                  <TouchableOpacity
                      testID={`profile-tab-${tab.value}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => handleTabChange(tab.value)}
                      activeOpacity={0.85}
                      style={[
                        themedStyles.segmentButton,
                        { marginLeft: index === 0 ? 0 : 8 },
                      ]}
                  >
                    <Animated.Text
                        adjustsFontSizeToFit
                        minimumFontScale={0.72}
                        numberOfLines={1}
                        style={[
                          themedStyles.segmentLabel,
                          index === 0
                              ? loadoutSegmentLabelAnimatedStyle
                              : index === 1
                                ? skinsSegmentLabelAnimatedStyle
                                : collectionSegmentLabelAnimatedStyle,
                        ]}
                    >
                      {tab.label}
                    </Animated.Text>
                  </TouchableOpacity>
                </SignalTab>
            );
          })}
        </Animated.View>
        <Animated.View
            accessibilityLabel={t("profile_page.stats.navigation")}
            accessibilityRole="tablist"
            pointerEvents={profileNavContentMode === "stats" ? "auto" : "none"}
            accessibilityElementsHidden={profileNavContentMode !== "stats"}
            importantForAccessibility={
              profileNavContentMode === "stats"
                  ? "auto"
                  : "no-hide-descendants"
            }
            style={[themedStyles.segmentLayer, statsSegmentLayerAnimatedStyle]}
        >
          {(["overview", "details"] as ProfileDashboardTab[]).map((tab, index) => {
            const active = statsDashboardTab === tab;
            return (
                <SignalTab key={tab}>
                  <TouchableOpacity
                      testID={`profile-stats-tab-${tab}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => handleStatsDashboardTabChange(tab)}
                      activeOpacity={0.85}
                      style={[
                        themedStyles.segmentButton,
                        { marginLeft: index === 0 ? 0 : 8 },
                      ]}
                  >
                    <Animated.Text
                        adjustsFontSizeToFit
                        minimumFontScale={0.76}
                        numberOfLines={1}
                        style={[
                          themedStyles.segmentLabel,
                          {
                            color: active
                              ? designTheme.COLORS.ON_SELECTED
                              : designTheme.COLORS.TEXT_SECONDARY,
                          },
                        ]}
                    >
                      {tab === "overview"
                        ? t("profile_page.stats.overview")
                        : t("profile_page.stats.details")}
                    </Animated.Text>
                  </TouchableOpacity>
                </SignalTab>
            );
          })}
        </Animated.View>
      </View>
  );
}
