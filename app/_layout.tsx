import { useThemeValue, useDesignSystem } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// 📄 app/_layout.tsx — Root Layout (layout gốc của toàn bộ app)
// Đây là component đầu tiên được mount.
// Nhiệm vụ:
//   - Kết hợp theme Paper + React Navigation thành CombinedAppTheme.
//   - Khởi tạo flow-tracer (debug/tracing).
//   - Bootstrap logic: kiểm tra region → khôi phục session → điều hướng.
//   - Wrap toàn bộ app bằng GestureHandler, PaperProvider,
//     ThemeProvider và PlausibleProvider.
//   - Định nghĩa Stack navigator với các screen: index, reauth, setup,
//     language, chat/[friendId], (authenticated).

import "~/utils/polyfills";
import { useThemeStore } from "~/hooks/useThemeStore";
import { useFonts } from "expo-font";
import {
  Stack,
  useGlobalSearchParams,
  usePathname,
  useRouter,
} from "expo-router";
import "~/utils/localization";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Appbar,
  DefaultTheme as PaperTheme,
  Provider as PaperProvider,
} from "react-native-paper";
import merge from "deepmerge";
import {
  DefaultTheme as NavigationTheme,
  ThemeProvider,
} from "expo-router/react-navigation";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppLanguageProvider } from "~/components/AppLanguageProvider";
import {
  AppState,
  Platform,
  StatusBar,
  View,
  type GestureResponderEvent,
} from "react-native";
import * as SystemUI from "expo-system-ui";
import Animated, {
  ReduceMotion,
  ReducedMotionConfig,
  useAnimatedStyle,
} from "react-native-reanimated";
import { SplashScreen } from "expo-router";
import { useTranslation } from "~/hooks/useAppTranslation";
import { initBackgroundFetch, stopBackgroundFetch } from "~/utils/wishlist";
import { useWishlistStore } from "~/hooks/useWishlistStore";
import PlausibleProvider from "~/components/PlausibleProvider";

import { useAccountStore } from "~/hooks/useAccountStore";
import { useUserStore } from "~/hooks/useUserStore";
import {
  canResumeUserSession,
  isReauthenticationRequiredError,
} from "~/utils/auth-session";
import { defaultUser } from "~/utils/valorant-api";
import { flowTracer } from "~/utils/flow-tracer";
import { useCombatStore } from "~/hooks/useCombatStore";
import { useFeatureStore } from "~/hooks/useFeatureStore";
import { useMatchStore } from "~/hooks/useMatchStore";
import { useProfileCacheStore } from "~/hooks/useProfileCacheStore";
import { ErrorBoundary } from "~/components/ErrorBoundary";
import LoadingScreen from "~/components/LoadingScreen";
import AppViewport from "~/components/ui/AppViewport";
import PaperIcon, { PaperBackIcon } from "~/components/ui/PaperIcon";
import { syncAllData } from "~/utils/data-sync";
import { useSessionHydrationStore } from "~/hooks/useSessionHydrationStore";
import { retryFailedSessionHydration } from "~/utils/session-hydration";
import { resolveStartupRegion } from "~/utils/startup-region";
import {
  getScreenOrientationForPathname,
  lockScreenOrientation,
} from "~/utils/screen-orientation";
import {
  isRiotAuthenticationError,
  isTransientNetworkError,
} from "~/utils/session-events";
import { MOTION_DURATION } from "~/constants/Motion";
import { useMotionPreference } from "~/hooks/useMotionPreference";
import { markAppInteractive } from "~/utils/startup-performance";
import { useStartupRecoveryWatchdog } from "~/hooks/useStartupRecoveryWatchdog";
import { useStartupHandoff } from "~/hooks/useStartupHandoff";
import StartupOverlay from "~/components/ui/StartupOverlay";
import { useNativeSplashHandoff } from "~/hooks/useNativeSplashHandoff";
import type { StartupPhase } from "~/constants/Startup";
import { getStartupCacheFallback } from "~/utils/startup-cache";
import { renewSavedAccountSession } from "~/services/accounts/session";
import { isSessionChangedError } from "~/utils/session-operations";
import {
  captureRootBootstrapRoute,
  resolveDevelopmentStartupHandoff,
  resolveRootBootstrapHandoffPath,
  type RootBootstrapRouteSnapshot,
} from "~/utils/root-bootstrap-route";
import { isMobileHandoffRouteAllowed } from "~/services/mobile-handoff/policy";

type CustomHeaderProps = {
  options: { title?: string };
  navigation: { goBack: () => void };
};

const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);

type StartupRecoveryState = {
  visible: boolean;
  canUseCachedData: boolean;
  cachedDataUpdatedAt: number | null;
  kind: "maintenance" | "unavailable";
};

const HIDDEN_STARTUP_RECOVERY: StartupRecoveryState = {
  visible: false,
  canUseCachedData: false,
  cachedDataUpdatedAt: null,
  kind: "unavailable",
};

/**
 * CombinedAppTheme — Theme tổng hợp từ react-native-paper và @react-navigation/native.
 * Ghi đè các màu sắc bằng Design System tokens (COLORS).
 *
 * - dark và màu sắc theo lựa chọn Signal sáng/tối.
 * - colors.primary: SIGNAL_TEXT (đủ tương phản trên nền).
 * - colors.background: BACKGROUND.
 * - colors.surface/card: SURFACE.
 * - colors.text: TEXT_PRIMARY.
 * - colors.placeholder: TEXT_SECONDARY.
 * - colors.backdrop: OVERLAY.
 * - colors.outlineVariant: BORDER.
 */
export const CombinedAppTheme = createThemeValue((theme) => ({
  ...merge(PaperTheme, NavigationTheme),
  dark: theme.dark,
  colors: {
    ...merge(PaperTheme.colors, NavigationTheme.colors),
    primary: theme.COLORS.SIGNAL_TEXT,
    accent: theme.COLORS.ACCENT,
    background: theme.COLORS.BACKGROUND,
    surface: theme.COLORS.SURFACE,
    card: theme.COLORS.SURFACE,
    text: theme.COLORS.TEXT_PRIMARY,
    placeholder: theme.COLORS.TEXT_SECONDARY,
    backdrop: theme.COLORS.OVERLAY,
    outlineVariant: theme.COLORS.BORDER,
    onPrimary: theme.dark ? theme.COLORS.PURE_BLACK : theme.COLORS.PURE_WHITE,
    onSurface: theme.COLORS.TEXT_PRIMARY, onSurfaceVariant: theme.COLORS.TEXT_SECONDARY,
    onBackground: theme.COLORS.TEXT_PRIMARY, outline: theme.COLORS.BORDER_STRONG,
    surfaceVariant: theme.COLORS.SURFACE_MUTED, secondaryContainer: theme.COLORS.SELECTED,
    onSecondaryContainer: theme.COLORS.ON_SELECTED, error: theme.COLORS.WARNING,
    elevation: { level0: "transparent", level1: theme.COLORS.SURFACE, level2: theme.COLORS.SURFACE,
      level3: theme.COLORS.SURFACE, level4: theme.COLORS.SURFACE, level5: theme.COLORS.SURFACE },
  },
}));

// Ngăn splash screen tự động ẩn — chúng ta tự ẩn sau bootstrap
SplashScreen.preventAutoHideAsync();

/**
 * CustomHeader — Component header tùy chỉnh dùng cho Stack.Screen.
 * Gồm nút Back và title.
 *
 * @param {Object} options - Options từ expo-router (chứa title).
 * @param {Object} navigation - Đối tượng navigation (chứa goBack).
 */
const CustomHeader = ({ options, navigation }: CustomHeaderProps) => {
  const themedCombinedAppTheme = useThemeValue(CombinedAppTheme);
  const { t } = useTranslation();
  return (
  <Appbar.Header
    style={{ backgroundColor: themedCombinedAppTheme.colors.background, elevation: 0 }}
  >
    <Appbar.Action icon={PaperBackIcon} isLeading accessibilityLabel={t("back")} color={themedCombinedAppTheme.colors.text} onPress={navigation.goBack} />
    <Appbar.Content
      title={options.title ?? ""}
      titleStyle={{ color: themedCombinedAppTheme.colors.text }}
    />
  </Appbar.Header>
  );
};

/**
 * RootLayout — Component layout gốc.
 *
 * State:
 * - bootstrappedRef (useRef, boolean): Đánh dấu đã chạy bootstrap một lần.
 * - touchSequenceRef (useRef, number): Đếm số lần touch để tracing.
 * - user (từ useUserStore): Thông tin người dùng.
 * - hydrated (từ useUserStore): Zustand store đã rehydrate chưa.
 * - setUser (từ useUserStore): Hàm cập nhật user.
 *
 * useEffect #1: Khởi tạo flowTracer (connect, global tracing, trace stores).
 * useEffect #2: Khởi tạo/dừng background fetch cho wishlist.
 * useEffect #3: Bootstrap flow (xem chi tiết bên trong).
 *
 * Bootstrap flow:
 *   1. Nếu allowDemoRoute (debug) → bỏ qua, ẩn splash.
 *   2. Đọc region từ AsyncStorage hoặc user store.
 *   3. Nếu không có region → điều hướng đến /setup.
 *   4. Nếu có region + session khả dụng → gọi buildAuthenticatedUser.
 *      - Thành công → cập nhật user, điều hướng đến /profile.
 *      - Thất bại → reset user, điều hướng đến /reauth.
 *   5. Nếu có region nhưng không thể resume → điều hướng đến /reauth.
 *
 * @returns {JSX.Element} Root layout.
 */
function RootLayoutContent() {
  useFonts({ SignalDisplay: require("../assets/fonts/signal/archivo-display-900.ttf"),
    SignalMono: require("../assets/fonts/signal/plex-medium.ttf") });
  useEffect(() => { void useThemeStore.getState().hydrate(); }, []);
  const designTheme = useDesignSystem();
  const themedCombinedAppTheme = useThemeValue(CombinedAppTheme);
  const reduceMotionEnabled = useMotionPreference();
  const router = useRouter();
  const pathname = usePathname();
  const { demo, startup } = useGlobalSearchParams<{ demo?: string | string[]; startup?: string | string[] }>();
  const startupPreview = __DEV__ && pathname === "/ui-qa" && startup === "1"
    && (demo === "1" || (Array.isArray(demo) && demo[0] === "1"));
  const { t } = useTranslation();
  const hydrated = useUserStore((state) => state.hydrated);
  const accountsHydrated = useAccountStore((state) => state.hydrated);
  const hydrationFailed = useSessionHydrationStore((state) => state.user === "failed" || state.accounts === "failed");
  const setUser = useUserStore((state) => state.setUser);
  const bootstrappedRef = useRef(false);
  const bootstrapRouteRef = useRef<RootBootstrapRouteSnapshot | null>(null);
  const touchSequenceRef = useRef(0);
  const startupWaitResolverRef = useRef<
    ((action: "retry" | "cache") => void) | null
  >(null);
  const [isPreloading, setIsPreloading] = useState(true);
  const [startupPhase, setStartupPhase] = useState<StartupPhase>("prepare");
  const [startupMessage, setStartupMessage] = useState("Preparing your VShop");
  const [startupRecovery, setStartupRecovery] = useState<StartupRecoveryState>(
    HIDDEN_STARTUP_RECOVERY
  );
  const [regionReadFailed, setRegionReadFailed] = useState(false);
  const storageFailed = hydrationFailed || regionReadFailed;
  const startupWatchdogExpired = useStartupRecoveryWatchdog(isPreloading);
  const { destination: startupDestination, committed: startupCommitted, requestHandoff } = useStartupHandoff(pathname);
  const { hideNativeSplash, nativeSplashReleased } = useNativeSplashHandoff();
  const startupSurfaceReady = useRef(false);
  const acknowledgeStartupSurface = useCallback(() => {
    startupSurfaceReady.current = true;
    hideNativeSplash();
  }, [hideNativeSplash]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && !nativeSplashReleased && startupSurfaceReady.current) hideNativeSplash();
    });
    return () => subscription.remove();
  }, [hideNativeSplash, nativeSplashReleased]);
  const completeStartup = useCallback((target: "/profile" | "/reauth" | "/setup", metricRoute: string) => {
    setStartupPhase("ready");
    requestHandoff(target, metricRoute);
    router.replace(target);
  }, [requestHandoff, router]);
  useEffect(() => {
    if (!startupCommitted) return;
    hideNativeSplash();
    if (nativeSplashReleased) setIsPreloading(false);
  }, [hideNativeSplash, nativeSplashReleased, startupCommitted]);
  const recordStartupHandoff = useCallback(() => {
    if (nativeSplashReleased && startupCommitted && startupDestination) markAppInteractive(startupDestination.metricRoute);
  }, [nativeSplashReleased, startupCommitted, startupDestination]);
  if (hydrated && accountsHydrated) {
    bootstrapRouteRef.current = captureRootBootstrapRoute(
      bootstrapRouteRef.current,
      { demo, isDev: __DEV__, pathname }
    );
  }
  const bootstrapPathname = bootstrapRouteRef.current?.pathname ?? pathname;
  const allowDemoRoute = bootstrapRouteRef.current?.allowDemoRoute ?? false;
  const allowMobileHandoffRoute = isMobileHandoffRouteAllowed({
    pathname,
    platform: Platform.OS,
    publicFlag: process.env.EXPO_PUBLIC_VSHOP_DESKTOP_HANDOFF,
  });
  const bootstrapHandoffPathname = resolveRootBootstrapHandoffPath(bootstrapPathname, pathname, allowMobileHandoffRoute);
  const requiredScreenOrientation = getScreenOrientationForPathname(pathname);

  /**
   * requestStartupRetry — Yêu cầu vòng bootstrap thử lại ngay lập tức.
   * Được bắn khi user bấm "Retry" trên LoadingScreen ở giai đoạn startup.
   * Side effect: resolve promise đang chờ trong waitForRecovery với "retry"
   * (reset backoff delay về 1.5s).
   */
  const requestStartupRetry = useCallback(() => {
    if (startupSurfaceReady.current) hideNativeSplash();
    const hydration = useSessionHydrationStore.getState();
    if (hydration.user === "failed" || hydration.accounts === "failed") {
      void retryFailedSessionHydration();
      return;
    }
    if (regionReadFailed) {
      setRegionReadFailed(false);
      return;
    }
    startupWaitResolverRef.current?.("retry");
  }, [hideNativeSplash, regionReadFailed]);

  /**
   * requestCachedStartup — Yêu cầu bootstrap dùng dữ liệu cache đã lưu.
   * Được bắn khi user chọn "Use cached data" trên LoadingScreen (chỉ hiện
   * khi hasUsableStartupCache cho phép). Side effect: điều hướng /profile
   * bằng dữ liệu cache thay vì chờ sync thành công.
   */
  const requestCachedStartup = useCallback(() => {
    startupWaitResolverRef.current?.("cache");
  }, []);

  // System chrome follows the selected appearance, including formerly dark-only match routes.
  useEffect(() => { void SystemUI.setBackgroundColorAsync(designTheme.COLORS.BACKGROUND); }, [designTheme.COLORS.BACKGROUND]);
  const topInsetAnimatedStyle = useAnimatedStyle(() => ({ backgroundColor: designTheme.COLORS.BACKGROUND }));

  // Combat session is always landscape; every other route is always portrait.
  // Re-apply the route lock after returning from the background because some
  // Android vendors can drop the Activity orientation request while suspended.
  useEffect(() => {
    const applyRequiredOrientation = () => {
      void lockScreenOrientation(requiredScreenOrientation);
    };

    applyRequiredOrientation();
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        applyRequiredOrientation();
      }
    });

    return () => subscription.remove();
  }, [requiredScreenOrientation]);

  // ── Effect 1: Khởi tạo flow-tracer ──
  useEffect(() => {
    flowTracer.connect();
    flowTracer.installGlobalTracing();
    flowTracer.traceZustandStore("useUserStore", useUserStore);
    flowTracer.traceZustandStore("useWishlistStore", useWishlistStore);
    flowTracer.traceZustandStore("useMatchStore", useMatchStore);
    flowTracer.traceZustandStore("useCombatStore", useCombatStore);
    flowTracer.traceZustandStore("useFeatureStore", useFeatureStore);
    flowTracer.traceZustandStore("useProfileCacheStore", useProfileCacheStore);
    flowTracer.startTrace("Vshop App Startup");
    flowTracer.track({
      type: "FUNCTION_CALL",
      label: "RootLayout mounted",
      source: {
        file: "app/_layout.tsx",
        componentName: "RootLayout",
      },
      tool: "Manual",
    });
  }, []);

  // ── Effect 2: Khởi tạo / dừng background fetch cho wishlist ──
  // FIX (L5): đọc `notificationEnabled` QUA subscription thay vì đọc 1 lần lúc
  // mount. Persist hydration là async (fallback AsyncStorage path) — trước đây
  // effect chạy trước khi store hydrate xong → đọc được default `false` → gọi
  // stopBackgroundFetch() và wishlist nền bị tắt cả session dù user đã bật.
  useEffect(() => {
    const syncBackgroundFetch = () => {
      const notificationEnabled =
        useWishlistStore.getState().notificationEnabled;
      if (notificationEnabled) {
        initBackgroundFetch();
      } else {
        stopBackgroundFetch();
      }
    };
    // Chạy ngay (path MMKV hydrate sync) + subscribe để bắt thay đổi sau hydrate
    const unsubscribe = useWishlistStore.subscribe(syncBackgroundFetch);
    syncBackgroundFetch();
    return unsubscribe;
  }, []);

  // ── Effect 3: Bootstrap — xác định route đầu tiên ──
  useEffect(() => {
    if (!hydrated || !accountsHydrated || storageFailed || bootstrappedRef.current) {
      return;
    }

    bootstrappedRef.current = true;

    if (allowDemoRoute || allowMobileHandoffRoute) {
      setStartupPhase("ready");
      requestHandoff(bootstrapHandoffPathname,
        allowMobileHandoffRoute
          ? "mobile-session-handoff"
          : bootstrapPathname === "/profile"
            ? "profile-demo"
            : "match-demo"
      );
      return;
    }

    let cancelled = false;

    const bootstrap = async () => {
      setStartupPhase("prepare");
      const sessionUser = useUserStore.getState().user;
      const regionResult = await resolveStartupRegion(sessionUser.region);
      if (cancelled) return;
      if (regionResult.kind === "unavailable") {
        setRegionReadFailed(true);
        return;
      }
      const region = regionResult.region;

      // Không có region => chưa setup lần đầu
      if (!region) {
        if (!cancelled) {
          completeStartup("/setup", "setup");
        }
        return;
      }

       // Keep the branded shell visible until every core authenticated source
       // is ready. The user requested a complete, usable app rather than a
       // cache-first screen that later fails when its APIs are stale.
       if (sessionUser.accessToken && sessionUser.id) {
        let syncUser = sessionUser;
        let retryDelayMs = 1_500;
        let silentRecoveryAttempted = false;

        const waitForRecovery = async (error: unknown) => {
          const cachedData = await getStartupCacheFallback(syncUser);
          if (cancelled) return true;

          const canUseCachedData = Boolean(cachedData);
          setStartupRecovery({
            visible: true,
            canUseCachedData,
            cachedDataUpdatedAt: cachedData?.completedAt ?? null,
            kind: isTransientNetworkError(error)
              ? "maintenance"
              : "unavailable",
          });
          const action = await new Promise<"auto" | "retry" | "cache">(
            (resolve) => {
              let settled = false;
              const finish = (result: "auto" | "retry" | "cache") => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                startupWaitResolverRef.current = null;
                resolve(result);
              };
              const timer = setTimeout(() => finish("auto"), retryDelayMs);
              startupWaitResolverRef.current = (result) => finish(result);
            }
          );

          if (cancelled) return true;
          setStartupRecovery(HIDDEN_STARTUP_RECOVERY);

          if (action === "cache" && canUseCachedData) {
            completeStartup("/profile", "profile-cached");
            return true;
          }
          if (action === "retry") {
            retryDelayMs = 1_500;
          } else {
            retryDelayMs = Math.min(retryDelayMs * 2, 10_000);
          }
          return false;
        };

        while (!cancelled) {
          try {
            setStartupPhase("session");
            syncUser = useUserStore.getState().user;
            if (!canResumeUserSession(syncUser, region)) {
              if (!cancelled) setStartupMessage("Restoring your Riot session");
              syncUser = await renewSavedAccountSession({ ...syncUser, region });
            }

            if (!cancelled) { setStartupMessage("Loading your VShop data"); setStartupPhase("data"); }
            await syncAllData(syncUser, syncUser.region || region);
            setStartupRecovery(HIDDEN_STARTUP_RECOVERY);

            if (!cancelled) {
              completeStartup("/profile", "profile");
            }
            return;
          } catch (error) {
            if (cancelled) return;

            if (isSessionChangedError(error)) {
              if (!useUserStore.getState().user.id) return;
              setStartupMessage("Restoring your Riot session");
              setStartupPhase("session");
              if (await waitForRecovery(error)) return;
              continue;
            }

            let recoveryError: unknown = error;
            if (isRiotAuthenticationError(error) && !silentRecoveryAttempted) {
              silentRecoveryAttempted = true;
              try {
                setStartupMessage("Refreshing your Riot session");
                setStartupPhase("session");
                syncUser = await renewSavedAccountSession(
                  useUserStore.getState().user
                );
                continue;
              } catch (renewError) {
                recoveryError = renewError;
              }
            }

            if (isReauthenticationRequiredError(recoveryError)) {
              // Preserve account identity and cache while the user signs in.
              completeStartup("/reauth", "reauth");
              return;
            }

            setStartupMessage(isTransientNetworkError(recoveryError)
              ? "Waiting for Riot services…"
              : "Unable to refresh data. Retry or use your saved data.");
            if (await waitForRecovery(recoveryError)) return;
            silentRecoveryAttempted = false;
          }
        }
        return;
      }

      // Có region nhưng không có session => đăng nhập
      if (!cancelled) {
        setUser({ ...defaultUser, region });
        completeStartup("/reauth", "reauth");
      }
    };

    void bootstrap();

    return () => {
      cancelled = true; // Cleanup: tránh setState sau khi unmount
      startupWaitResolverRef.current?.("retry");
      startupWaitResolverRef.current = null;
      // FIX (L13): cho phép bootstrap chạy lại nếu effect được tear-down rồi
      // mount lại (deps đổi giữa chừng). Trước đây bootstrappedRef giữ true
      // mãi → lần re-run bị return sớm → isPreloading kẹt true, app kẹt dưới
      // LoadingScreen vĩnh viễn.
      bootstrappedRef.current = false;
    };
  }, [
    accountsHydrated,
    allowDemoRoute,
    allowMobileHandoffRoute,
    bootstrapPathname,
    bootstrapHandoffPathname,
    completeStartup,
    hydrated,
    storageFailed,
    requestHandoff,
    router,
    setUser,
  ]);

  // A development preview can receive its live URL after the launch snapshot.
  // Reconcile only while starting an allowed demo; production session policy stays in bootstrap.
  useEffect(() => {
    if (!hydrated || !accountsHydrated || storageFailed) return;
    const target = resolveDevelopmentStartupHandoff({ demo, isDev: __DEV__, pathname }, isPreloading);
    if (target) {
      setStartupPhase("ready");
      requestHandoff(target, "ui-demo");
    }
  }, [accountsHydrated, demo, hydrated, isPreloading, pathname, requestHandoff, storageFailed]);

  /**
   * handleGlobalTouchStart — Handler global cho mọi touch event.
   * Dùng để tracing UI events qua flowTracer.
   *
   * @param {GestureResponderEvent} event - Event touch từ React Native.
   * @returns {boolean} false (không claim responder).
   */
  const handleGlobalTouchStart = (event: GestureResponderEvent) => {
    const touch = event.nativeEvent;
    touchSequenceRef.current += 1;

    flowTracer.track({
      type: "UI_EVENT",
      label: `Touch #${touchSequenceRef.current} on ${pathname || "unknown route"}`,
      source: {
        file: "app/_layout.tsx",
        componentName: "RootLayout",
        functionName: "onStartShouldSetResponderCapture",
      },
      input: {
        route: pathname,
        target: touch.target,
        pageX: Math.round(touch.pageX),
        pageY: Math.round(touch.pageY),
        locationX: Math.round(touch.locationX),
        locationY: Math.round(touch.locationY),
        timestamp: touch.timestamp,
      },
      tool: "Manual",
    });

    return false;
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ReducedMotionConfig mode={reduceMotionEnabled ? ReduceMotion.Always : ReduceMotion.Never} />
      <AppViewport orientation={requiredScreenOrientation}>
      <ErrorBoundary>
      <View
        style={{ flex: 1 }}
        onStartShouldSetResponderCapture={handleGlobalTouchStart}
      >
        <View style={{ flex: 1 }} pointerEvents={isPreloading ? "none" : "auto"}
          aria-hidden={isPreloading} accessibilityElementsHidden={isPreloading}
          importantForAccessibility={isPreloading ? "no-hide-descendants" : "auto"}>
        <PlausibleProvider>
          {/* SafeAreaView phía trên (status bar) */}
          <StatusBar
            animated={!reduceMotionEnabled}
            backgroundColor={designTheme.COLORS.BACKGROUND}
            barStyle={
              designTheme.dark ? "light-content" : "dark-content"
            }
          />
          {!startupPreview && <AnimatedSafeAreaView
            edges={["top"]}
            style={topInsetAnimatedStyle}
          />}
          <PaperProvider theme={themedCombinedAppTheme} settings={{ icon: PaperIcon }}>
            <ThemeProvider value={themedCombinedAppTheme}>
              <Stack
                screenOptions={{
                  headerStyle: {
                    backgroundColor: themedCombinedAppTheme.colors.background,
                  },
                  headerTintColor: themedCombinedAppTheme.colors.text,
                  header: (props) => <CustomHeader {...props} />,
                  gestureEnabled: true,
                  animation: reduceMotionEnabled ? "none" : "slide_from_right",
                  animationDuration: MOTION_DURATION.standard,
                  contentStyle: { backgroundColor: designTheme.COLORS.BACKGROUND },
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="reauth" options={{ headerShown: false }} />
                <Stack.Screen name="setup" options={{ headerShown: false }} />
                <Stack.Screen name="session_handoff" options={{ headerShown: false }} />
                <Stack.Screen
                  name="language"
                  options={{ presentation: "modal", title: t("language") }}
                />
                <Stack.Screen
                  name="chat/[friendId]"
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name="(authenticated)"
                  options={{ headerShown: false }}
                />
              </Stack>
            </ThemeProvider>
          </PaperProvider>
        </PlausibleProvider>
        </View>
        <StartupOverlay active={isPreloading} onHidden={recordStartupHandoff}>
            <LoadingScreen
              onReady={acknowledgeStartupSurface}
              phase={startupPhase}
              message={startupRecovery.visible ? startupMessage : undefined}
              showRecoveryActions={startupRecovery.visible || storageFailed}
              recoveryMessage={storageFailed ? t("startup_recovery.storage_unavailable", {
                defaultValue: "Your saved session could not be read. Retry to load it again; your saved data has not been erased.",
              }) : undefined}
              canUseCachedData={!storageFailed && startupRecovery.canUseCachedData}
              recoveryKind={startupRecovery.kind}
              cachedDataUpdatedAt={startupRecovery.cachedDataUpdatedAt}
              onRetry={requestStartupRetry}
              onUseCachedData={requestCachedStartup}
              showUpdateRecovery={
                startupWatchdogExpired || startupRecovery.visible || storageFailed
              }
            />
        </StartupOverlay>
      </View>
      </ErrorBoundary>
      </AppViewport>
    </GestureHandlerRootView>
  );
}

function RootLayout() {
  return <AppLanguageProvider><RootLayoutContent /></AppLanguageProvider>;
}

export default RootLayout;
