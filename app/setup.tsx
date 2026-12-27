import PhoneSetup from "~/components/PhoneSetup";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📄 app/setup.tsx — Màn hình thiết lập lần đầu (onboarding)
// Gồm 2-3 trang cuộn ngang:
//   1. Giới thiệu (hero image + welcome)
//   2. Chọn khu vực (region)
//   3. Đăng nhập (sign-in) – chỉ hiện nếu đã chọn region

import { useMemo, useRef, useState } from "react";
import { useTranslation } from "~/hooks/useAppTranslation";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import {
  Button,
  Paragraph,
  RadioButton,
  Title,
  useTheme,
} from "react-native-paper";
import { CachedImage as Image } from "~/components/CachedImage";
import { regions } from "~/utils/misc";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUserStore } from "~/hooks/useUserStore";
import LoginWebView from "~/components/LoginWebView";
import GlassCard from "~/components/ui/GlassCard";
import { useAppWindowDimensions } from "~/components/ui/AppViewport";

import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Hằng số layout ───────────────────────────────────────────────────────────
const FOOTER_HEIGHT = 92;         // Chiều cao vùng footer (chứa Back / Next)
const HORIZONTAL_PADDING = 20;    // Padding ngang cho các trang

/**
 * Setup — Component onboarding chính.
 *
 * State:
 * - scrollViewRef (useRef<ScrollView>): Tham chiếu đến ScrollView paging để
 *   điều khiển cuộn trang bằng code.
 * - offsetX (state, number): Vị trí cuộn ngang hiện tại (px).
 * - user (từ useUserStore): Đối tượng user chứa region, accessToken, ...
 * - setUser (từ useUserStore): Hàm cập nhật user store.
 *
 * Giá trị tính toán:
 * - pageHeight: Chiều cao mỗi trang = max(560, window - safe - footer).
 * - heroImageHeight: Chiều cao ảnh hero = min(34% window, 300).
 * - loginHeight: Chiều cao tối thiểu cho webview đăng nhập.
 *
 * @returns {JSX.Element} Màn hình onboarding.
 */
function Setup() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const scrollViewRef = useRef<ScrollView>(null);
  const [offsetX, setOffsetX] = useState(0);            // Vị trí cuộn ngang (px)
  const { t } = useTranslation();
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);
  const { colors } = useTheme();
  const { width: windowWidth, height: windowHeight } = useAppWindowDimensions();
  const insets = useSafeAreaInsets();

  // Chiều cao mỗi slide, đảm bảo tối thiểu 560px
  const pageHeight = useMemo(
    () =>
      Math.max(
        560,
        windowHeight - insets.top - insets.bottom - FOOTER_HEIGHT
      ),
    [insets.bottom, insets.top, windowHeight]
  );

  // Chiều cao ảnh hero (không vượt quá 300px)
  const heroImageHeight = Math.min(windowHeight * 0.34, 300);
  // Chiều cao tối thiểu cho LoginWebView
  const loginHeight = Math.max(430, pageHeight - 144);

  return (
    <View style={themedStyles.root}>
      {/* ScrollView paging ngang – mỗi slide là một "trang" */}
      <ScrollView
        style={themedStyles.pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        ref={scrollViewRef}
        scrollEnabled={false}
        // Lưu vị trí cuộn khi vừa chuyển trang xong (dùng bật/tắt Back/Next)
        onMomentumScrollEnd={(event) =>
          setOffsetX(event.nativeEvent.contentOffset.x)
        }
      >
        {/* ── Slide 1: Giới thiệu ── */}
        <View
          style={{
            justifyContent: "space-evenly",
            width: windowWidth,
            height: pageHeight,
            paddingHorizontal: HORIZONTAL_PADDING,
            paddingVertical: 12,
          }}
        >
          <GlassCard variant="flat" style={{ overflow: "hidden" }} contentStyle={{ padding: 0 }}>
            <Image
              style={{
                height: heroImageHeight,
                width: "100%",
              }}
              contentFit="cover"
              source={require("~/assets/images/mockup.png")}
            />
            <View
              style={{
                flexDirection: "column",
                padding: 20,
              }}
            >
              <Paragraph style={{ color: designTheme.COLORS.TEXT_SECONDARY }}>
                VShop mobile
              </Paragraph>
              <Title
                style={{ fontSize: 30, fontWeight: "700", color: designTheme.COLORS.TEXT_PRIMARY }}
              >
                {t("welcome")}
              </Title>
              <Paragraph style={{ color: designTheme.COLORS.TEXT_SECONDARY }}>
                {t("promotional")}
              </Paragraph>
            </View>
          </GlassCard>
        </View>

        {/* ── Slide 2: Chọn khu vực ── */}
        <View
          style={{
            width: windowWidth,
            height: pageHeight,
            padding: HORIZONTAL_PADDING,
            paddingTop: 12,
            paddingBottom: 12,
          }}
        >
          <GlassCard variant="flat" style={{ flex: 1 }} contentStyle={{ flex: 1 }}>
            <Title
              style={{ fontSize: 28, fontWeight: "700", color: designTheme.COLORS.TEXT_PRIMARY }}
            >
              {t("region")}
            </Title>
            <Paragraph style={{ color: designTheme.COLORS.TEXT_SECONDARY, marginBottom: 10 }}>
              {t("region_info")}
            </Paragraph>
            <RadioButton.Group
              onValueChange={(value) => {
                setUser({ ...user, region: value });
                AsyncStorage.setItem("region", value); // Lưu region vào bộ nhớ
              }}
              value={user.region}
            >
              {regions.map((region) => (
                <RadioButton.Item
                  key={region}
                  label={`${t(`regions.${region}`)} (${region.toUpperCase()})`}
                  value={region}
                  color={designTheme.COLORS.PURE_BLACK}
                  uncheckedColor={designTheme.COLORS.TEXT_SECONDARY}
                  labelStyle={{ color: designTheme.COLORS.TEXT_PRIMARY }}
                />
              ))}
            </RadioButton.Group>
          </GlassCard>
        </View>

        {/* ── Slide 3: Đăng nhập — chỉ hiện nếu đã chọn region ── */}
        {user.region.length > 0 && (
          <View
            style={{
              width: windowWidth,
              height: pageHeight,
              paddingHorizontal: HORIZONTAL_PADDING,
              paddingTop: 12,
              paddingBottom: 12,
            }}
          >
            <GlassCard variant="flat" style={{ flex: 1 }} contentStyle={{ flex: 1 }}>
              <View
                style={{
                  paddingBottom: 10,
                }}
              >
                <Title
                  style={{ fontSize: 26, fontWeight: "700", color: designTheme.COLORS.TEXT_PRIMARY }}
                >
                  {t("signin")}
                </Title>
                <Paragraph style={{ marginBottom: 4, color: designTheme.COLORS.TEXT_SECONDARY }}>
                  {t("signin_info")}
                </Paragraph>
              </View>
              <LoginWebView minHeight={loginHeight} />
            </GlassCard>
          </View>
        )}
      </ScrollView>

      {/* ── Footer: Back / Next ── */}
      <View
        style={{
          paddingHorizontal: HORIZONTAL_PADDING,
          paddingBottom: Math.max(8, insets.bottom + 8),
        }}
      >
        <GlassCard variant="flat">
          <View style={{ flexDirection: "row" }}>
            {/* Nút Back – disabled ở trang đầu tiên */}
            <Button
              onPress={() => {
                const x = offsetX - windowWidth;
                scrollViewRef.current?.scrollTo({ x, animated: true });
                setOffsetX(x);
              }}
              style={{ width: "50%" }}
              disabled={Math.round(offsetX) === 0}
              labelStyle={{ color: designTheme.COLORS.TEXT_SECONDARY }}
            >
              {t("back")}
            </Button>
            {/* Nút Next – disabled nếu chưa chọn region ở trang 2,
                hoặc đang ở trang cuối (trang 3 / index 2) */}
            <Button
              onPress={() => {
                const x = offsetX + windowWidth;
                scrollViewRef.current?.scrollTo({ x, animated: true });
                setOffsetX(x);
              }}
              style={{ width: "50%" }}
              disabled={
                Math.round(offsetX / windowWidth) === 2 ||
                (Math.round(offsetX / windowWidth) === 1 &&
                  user.region.length <= 0)
              }
              labelStyle={{ color: designTheme.COLORS.PURE_BLACK }}
            >
              {t("next")}
            </Button>
          </View>
        </GlassCard>
      </View>

      {/* SafeAreaView phía dưới cùng để đảm bảo không bị notch che */}
      <SafeAreaView style={{ backgroundColor: colors.background }} />
    </View>
  );
}

export default Platform.OS === "web" ? Setup : PhoneSetup;

// ─── Styles ────────────────────────────────────────────────────────────────────
const styles = createThemeValue((theme) => (StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.COLORS.BACKGROUND,
  },
  pager: {
    flex: 1,     // ScrollView chiếm phần còn lại sau footer
  },
})));
