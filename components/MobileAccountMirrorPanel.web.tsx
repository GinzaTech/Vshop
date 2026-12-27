import { useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
import { useEffect, useMemo } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "~/hooks/useAppTranslation";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useMobileAccountMirror } from "~/hooks/useMobileAccountMirror";
import { getPentestCompanionClient } from "~/services/pentest-companion/client.web";
import { createTransferredSessionDependencies } from "~/services/accounts/transferred-session.runtime";
import { RADIUS, SPACING, TYPOGRAPHY } from "~/constants/DesignSystem";

type Props = Readonly<{ mode: "import" | "accounts" }>;

/**
 * Map mã lỗi nội bộ → i18n key (B4): các nhóm lỗi có cách xử lý khác nhau
 * (re-auth trên điện thoại / hết hạn → bắt đầu lại / bị thay thế / dữ liệu
 * bị từ chối) thay vì một câu chung chung. Mã lạ → key generic.
 */
const MIRROR_ERROR_KEYS: Readonly<Record<string, string>> = {
  MOBILE_ACCOUNT_NEEDS_REAUTH: "mobile_mirror.errorNeedsReauth",
  MOBILE_VAULT_EXPIRED: "mobile_mirror.errorExpired",
  MOBILE_HANDOFF_EXPIRED: "mobile_mirror.errorExpired",
  MOBILE_HANDOFF_REPLAYED: "mobile_mirror.errorExpired",
  SESSION_CHANGED: "mobile_mirror.errorSuperseded",
  SESSION_BUSY: "mobile_mirror.errorSuperseded",
  TRANSFERRED_SNAPSHOT_REJECTED: "mobile_mirror.errorRejected",
  TRANSFERRED_ACCOUNT_REJECTED: "mobile_mirror.errorRejected",
  TRANSFERRED_ACCOUNT_ACTIVATION_FAILED: "mobile_mirror.errorRejected",
};

const mirrorErrorKey = (errorCode: string | null) =>
  (errorCode && MIRROR_ERROR_KEYS[errorCode]) || "mobile_mirror.error";

export default function MobileAccountMirrorPanel({ mode }: Props) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const runtime = useMemo(() => {
    try {
      return {
        client: getPentestCompanionClient(),
        dependencies: createTransferredSessionDependencies(),
      };
    } catch {
      return null;
    }
  }, []);
  if (!runtime) {
    return (
      <View style={themedStyles.panel}>
        <Text accessibilityRole="alert" style={themedStyles.error}>
          {t("mobile_mirror.unavailable")}
        </Text>
      </View>
    );
  }
  return <ConnectedMobileAccountMirrorPanel mode={mode} {...runtime} />;
}

function ConnectedMobileAccountMirrorPanel({
  mode,
  client,
  dependencies,
}: Props & Readonly<{
  client: ReturnType<typeof getPentestCompanionClient>;
  dependencies: ReturnType<typeof createTransferredSessionDependencies>;
}>) {
  const themedStyles = useThemeValue(styles);
  const { t } = useTranslation();
  const router = useRouter();
  const mirror = useMobileAccountMirror({ client, dependencies });
  const busy = ["checking", "waiting_for_phone", "importing", "activating"]
    .includes(mirror.status);
  // Activation là nguyên tử (session mutex + rollback all-or-nothing): không
  // thể hủy an toàn giữa chừng nên ẩn nút Cancel, chỉ cho hủy khi còn đang chờ.
  const cancellable = ["checking", "waiting_for_phone", "importing"]
    .includes(mirror.status);

  // Rời màn hình (đóng login/popup) phải dừng vòng chờ điện thoại để không
  // tự consume + tự switch account khi không còn UI nào hiển thị kết quả.
  useEffect(() => () => mirror.abortWait(), [mirror]);

  if (mode === "accounts") {
    if (!mirror.manifest) return null;
    return (
      <View style={themedStyles.panel} testID="mobile-mirror-accounts">
        <View style={themedStyles.headingRow}>
          <Text accessibilityRole="header" style={themedStyles.title}>
            {t("mobile_mirror.accounts_title")}
          </Text>
          <Text style={themedStyles.badge}>
            {t("mobile_mirror.account_count", { count: mirror.manifest.accounts.length })}
          </Text>
        </View>
        <Text style={themedStyles.description}>{t("mobile_mirror.accounts_description")}</Text>
        {mirror.manifest.accounts.map((account) => {
          const selected = account.handle === mirror.activeHandle;
          const disabled = selected || mirror.status === "activating" ||
            account.tokenStatus === "needs_reauth";
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${account.name}#${account.tagLine}`}
              accessibilityState={{
                selected,
                disabled,
                busy: mirror.status === "activating" && !selected,
              }}
              disabled={disabled}
              key={account.handle}
              onPress={() => { void mirror.activate(account.handle).catch(() => undefined); }}
              style={[themedStyles.accountRow, selected && themedStyles.accountSelected]}
              testID={`mobile-mirror-account-${account.handle}`}
            >
              <View style={themedStyles.accountCopy}>
                <Text style={themedStyles.accountName}>{account.name}#{account.tagLine}</Text>
                <Text style={themedStyles.accountMeta}>
                  {account.region.toUpperCase()} · {account.tokenStatus === "ready"
                    ? t("mobile_mirror.ready")
                    : t("mobile_mirror.needs_reauth")}
                </Text>
              </View>
              <Text style={themedStyles.accountState}>
                {selected ? t("mobile_mirror.current") : t("mobile_mirror.switch")}
              </Text>
            </Pressable>
          );
        })}
        {mirror.status === "error" ? (
          <Text accessibilityRole="alert" style={themedStyles.error}>
            {t(mirrorErrorKey(mirror.errorCode))}
          </Text>
        ) : null}
      </View>
    );
  }

  const start = async () => {
    try {
      await mirror.start();
      router.replace("/profile");
    } catch {
      // The hook publishes a stable localized error state.
    }
  };

  return (
    <View style={themedStyles.panel} testID="mobile-mirror-import">
      <Text style={themedStyles.eyebrow}>{t("mobile_mirror.eyebrow")}</Text>
      <Text style={themedStyles.title}>{t("mobile_mirror.title")}</Text>
      <Text style={themedStyles.description}>{t("mobile_mirror.description")}</Text>
      {mirror.status === "waiting_for_phone" ? (
        <Text accessibilityLiveRegion="polite" style={themedStyles.status}>
          {t("mobile_mirror.waiting")}
        </Text>
      ) : busy ? (
        <Text accessibilityLiveRegion="polite" style={themedStyles.status}>
          {t("mobile_mirror.working")}
        </Text>
      ) : null}
      {mirror.status === "error" ? (
        <Text accessibilityRole="alert" style={themedStyles.error}>
          {t(mirrorErrorKey(mirror.errorCode))}
        </Text>
      ) : null}
      <View style={themedStyles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={() => { void start(); }}
          style={[themedStyles.primaryButton, busy && themedStyles.disabled]}
          testID="mobile-mirror-start"
        >
          <Text style={themedStyles.primaryText}>{t("mobile_mirror.start")}</Text>
        </Pressable>
        {cancellable ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => { void mirror.cancel(); }}
            style={themedStyles.secondaryButton}
            testID="mobile-mirror-cancel"
          >
            <Text style={themedStyles.secondaryText}>{t("mobile_mirror.cancel")}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = createThemeValue((theme) => (StyleSheet.create({
  panel: {
    backgroundColor: theme.COLORS.SURFACE,
    borderColor: theme.COLORS.BORDER_STRONG,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    gap: SPACING.sm,
    padding: SPACING.md,
    width: "100%",
  },
  headingRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  eyebrow: { color: theme.COLORS.TEXT_SECONDARY, fontSize: TYPOGRAPHY.caption, fontWeight: "800" },
  title: { color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.titleSmall, fontWeight: "900" },
  description: { color: theme.COLORS.TEXT_SECONDARY, fontSize: TYPOGRAPHY.bodySmall, lineHeight: 20 },
  status: { color: theme.COLORS.STATUS_INFO, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "700" },
  error: { color: theme.COLORS.WARNING, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "700" },
  badge: { backgroundColor: theme.COLORS.SURFACE_MUTED, borderRadius: RADIUS.chip, color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.caption, fontWeight: "800", paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xxs },
  actions: { flexDirection: "row", gap: SPACING.sm },
  primaryButton: { alignItems: "center", backgroundColor: theme.COLORS.PURE_BLACK, borderRadius: RADIUS.button, flex: 1, justifyContent: "center", minHeight: 48, paddingHorizontal: SPACING.md },
  secondaryButton: { alignItems: "center", borderColor: theme.COLORS.BORDER_STRONG, borderRadius: RADIUS.button, borderWidth: 1, justifyContent: "center", minHeight: 48, paddingHorizontal: SPACING.md },
  primaryText: { color: theme.COLORS.PURE_WHITE, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "800" },
  secondaryText: { color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.bodySmall, fontWeight: "800" },
  disabled: { opacity: 0.45 },
  accountRow: { alignItems: "center", borderColor: theme.COLORS.BORDER, borderRadius: RADIUS.md, borderWidth: 1, flexDirection: "row", gap: SPACING.sm, minHeight: 58, padding: SPACING.sm },
  accountSelected: { borderColor: theme.COLORS.SUCCESS, backgroundColor: theme.COLORS.SURFACE_MUTED },
  accountCopy: { flex: 1, minWidth: 0 },
  accountName: { color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.body, fontWeight: "800" },
  accountMeta: { color: theme.COLORS.TEXT_SECONDARY, fontSize: TYPOGRAPHY.caption },
  accountState: { color: theme.COLORS.TEXT_PRIMARY, fontSize: TYPOGRAPHY.caption, fontWeight: "800" },
})));
