import { SignalPress } from "~/components/ui/SignalPress";
import { useDesignSystem, useThemeValue } from "~/hooks/useDesignSystem";
import { createThemeValue } from "~/constants/ThemeValues";
// ===== Import thư viện =====
import React from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { useTranslation } from "~/hooks/useAppTranslation";

import { useUserStore } from "~/hooks/useUserStore";
import GlassCard from "~/components/ui/GlassCard";
import AppIcon from "~/components/ui/AppIcon";
import { CachedImage } from "~/components/CachedImage";
import type { AppIconName } from "~/components/ui/app-icon-registry";

import { useChatStore, type ChatFriend } from "~/utils/chat-store";
import { refreshFriendsRoster } from "~/utils/chat-service";
import { router, useFocusEffect, useNavigation } from "expo-router";
import AppRefreshControl from "~/components/ui/AppRefreshControl";
import { useAsyncRefresh } from "~/hooks/useAsyncRefresh";
import { filterFriendsByRiotId } from "~/utils/friend-search";
import { isOnlineFriend } from "~/utils/friend-presence";
import { getFriendCardArt, normalizeFriendCardId, subscribeFriendCardAssets } from "~/utils/friend-card";
import { getAssets } from "~/utils/valorant-assets";

const EMPTY_FRIEND_CARDS = Object.freeze([]);
const readFriendCards = () => {
  const cards = getAssets().cards;
  return Array.isArray(cards) ? cards : EMPTY_FRIEND_CARDS;
};
const subscribeFriendCards = (onChange: () => void) => subscribeFriendCardAssets(readFriendCards, onChange);

// FriendStateInfo: thông tin hiển thị cho trạng thái của bạn bè
type FriendStateInfo = { icon: AppIconName; color: string; label: string };

// STATE_ICONS: mapping trạng thái → icon, màu sắc, label
const STATE_ICONS: Record<string, FriendStateInfo> = createThemeValue((theme) => ({
  chat: { icon: "connected", color: theme.COLORS.SUCCESS, label: "friends_page.in_menu" },
  online: { icon: "connected", color: theme.COLORS.SUCCESS, label: "friends_page.online" },
  dnd: { icon: "connected", color: theme.COLORS.STATUS_BUSY, label: "friends_page.dnd" },
  away: { icon: "clock", color: theme.COLORS.STATUS_AWAY, label: "friends_page.idle" },
  mobile: { icon: "connected", color: theme.COLORS.STATUS_INFO, label: "friends_page.mobile" },
  offline: { icon: "disconnected", color: theme.COLORS.TEXT_SECONDARY, label: "friends_page.offline" },
}));

// FRIEND_STATE_ORDER: thứ tự sắp xếp bạn bè theo trạng thái
const FRIEND_STATE_ORDER: Record<string, number> = { chat: 0, online: 0, mobile: 0, away: 1, offline: 2, dnd: 3 };

/**
 * FriendsScreen – Hiển thị danh sách bạn bè (Riot Friends) kèm trạng thái
 * online/offline, tìm kiếm theo Riot ID, pull-to-refresh và nút retry.
 *
 * State:
 * - friendsObj/status (từ useChatStore): object bạn bè + trạng thái kết nối.
 * - loadingRoster/loadError: trạng thái fetch roster khi màn hình focus.
 * - searchVisible/searchQuery: thanh tìm kiếm gắn trên header.
 * - friends (useMemo): sort theo trạng thái (online → away → offline → dnd),
 *   cùng trạng thái thì sort theo tên alphabet.
 * - visibleFriends (useMemo): friends đã lọc theo Riot ID (name#tag).
 *
 * useFocusEffect: yêu cầu roster mới mỗi lần điều hướng vào màn hình,
 * không xóa cache cũ trong lúc tải.
 *
 * @returns {JSX.Element} Màn hình danh sách bạn bè.
 */
export default function FriendsScreen() {
  const designTheme = useDesignSystem();
  const themedStyles = useThemeValue(styles);
  const themedSTATE_ICONS = useThemeValue(STATE_ICONS);
  const { t } = useTranslation();
  const navigation = useNavigation();

  // Lấy dữ liệu từ store
  const friendsObj = useChatStore((state) => state.friends); // Object bạn bè {id: ChatFriend}
  const status = useChatStore((state) => state.status);      // Trạng thái kết nối chat
  const friendCards = React.useSyncExternalStore(subscribeFriendCards, readFriendCards, readFriendCards);
  const [loadingRoster, setLoadingRoster] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [searchVisible, setSearchVisible] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  // useLayoutEffect: gắn nút toggle tìm kiếm vào header bên phải của screen.
  // Re-run khi searchVisible đổi để đổi icon magnify/close (đóng thanh tìm
  // kiếm cũng reset query). Cleanup do React Navigation tự quản.
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <SignalPress
          testID="friends-search-toggle"
          onPress={() => {
            setSearchVisible((visible) => {
              if (visible) setSearchQuery("");
              return !visible;
            });
          }}
          style={({ pressed }) => [
            themedStyles.searchHeaderButton,
            pressed && themedStyles.friendRowPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            searchVisible
              ? t("friends_page.close_search")
              : t("friends_page.open_search")
          }
        >
          <AppIcon
            name={searchVisible ? "close" : "friendSearch"}
            size={24}
            color={designTheme.COLORS.TEXT_PRIMARY}
            decorative
          />
        </SignalPress>
      ),
    });
  }, [designTheme.COLORS.TEXT_PRIMARY, navigation, searchVisible, t, themedStyles.friendRowPressed, themedStyles.searchHeaderButton]);

  // friends: mảng bạn bè đã sắp xếp (memoized)
  // Thứ tự: online (chat/mobile) → away → offline → dnd
  // Cùng trạng thái thì sort theo tên alphabet
  const friends = React.useMemo(
    () =>
      Object.values(friendsObj).filter((friend) => isOnlineFriend(friend, status)).sort((left, right) => {
        const leftOrder = FRIEND_STATE_ORDER[left.show.trim().toLowerCase()] ?? 2;
        const rightOrder = FRIEND_STATE_ORDER[right.show.trim().toLowerCase()] ?? 2;
        if (leftOrder !== rightOrder) return leftOrder - rightOrder;
        const leftName = left.gameName && left.gameName !== "Unknown" ? left.gameName : "\uffff";
        const rightName = right.gameName && right.gameName !== "Unknown" ? right.gameName : "\uffff";
        return leftName.localeCompare(rightName);
      }),
    [friendsObj, status]
  );

  // Query đã trim + lowercase — ổn định làm dependency cho memo lọc bên dưới
  const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase();
  // visibleFriends: danh sách bạn bè đã lọc theo Riot ID (name#tag)
  const visibleFriends = React.useMemo(
    () => filterFriendsByRiotId(friends, normalizedSearchQuery),
    [friends, normalizedSearchQuery],
  );

  /**
   * refreshFriends – Gọi API lấy lại roster bạn bè với credentials mới nhất
   * (đọc trực tiếp qua useUserStore.getState() thay vì closure để tránh
   * dùng token stale). Throw Error nếu thiếu accessToken/entitlements/region/id.
   * Side effects: network XMPP; được dùng cho focus refresh + pull-to-refresh.
   */
  const refreshFriends = React.useCallback(async () => {
    const latestUser = useUserStore.getState().user;
    if (
      !latestUser.accessToken ||
      !latestUser.entitlementsToken ||
      !latestUser.region ||
      !latestUser.id
    ) {
      throw new Error(t("friends_page.connection_error"));
    }

    await refreshFriendsRoster({
      accessToken: latestUser.accessToken,
      entitlementsToken: latestUser.entitlementsToken,
      region: latestUser.region,
      userId: latestUser.id,
    });
  }, [t]);

  // Mỗi lần điều hướng vào Bạn bè đều yêu cầu roster mới. Không xoá cache cũ
  // trong lúc tải để tránh màn hình trống khi mạng chập chờn.
  useFocusEffect(
    React.useCallback(() => {
      let active = true;
      setLoadingRoster(true);
      setLoadError(null);

      void refreshFriends()
        .catch(() => {
          if (active) setLoadError(t("friends_page.connection_error"));
        })
        .finally(() => {
          if (active) setLoadingRoster(false);
        });

      return () => {
        active = false;
      };
    }, [refreshFriends, t])
  );

  const { refreshing, onRefresh } = useAsyncRefresh(refreshFriends);
  // retryFriends: thử lại fetch roster từ nút Retry trên empty state
  // (cùng luồng với refreshFriends nhưng đặt lại loading/error state cục bộ)
  const retryFriends = React.useCallback(() => {
    setLoadingRoster(true);
    setLoadError(null);
    void refreshFriends()
      .catch(() => setLoadError(t("friends_page.connection_error")))
      .finally(() => setLoadingRoster(false));
  }, [refreshFriends, t]);

  // renderFriend: render một hàng bạn bè (chấm trạng thái, tên, status text, icon)
  const renderFriend = ({ item }: { item: ChatFriend }) => {
    const cardArt = getFriendCardArt(item, friendCards);
    const displayName = item.gameName && item.gameName !== "Unknown"
      ? item.tagLine ? `${item.gameName}#${item.tagLine}` : item.gameName
      : t("friends_page.loading");

    // Xác định thông tin trạng thái dựa trên item.show
    const show = item.show.trim().toLowerCase();
    let stateInfo = themedSTATE_ICONS.offline;
    if (show === "chat") stateInfo = themedSTATE_ICONS.chat;
    if (show === "online") stateInfo = themedSTATE_ICONS.online;
    if (show === "dnd") stateInfo = themedSTATE_ICONS.dnd;
    if (show === "away") stateInfo = themedSTATE_ICONS.away;
    if (show === "mobile") stateInfo = themedSTATE_ICONS.mobile;

    return (
      // Pressable: khi nhấn vào → mở chat với bạn đó
      <SignalPress
        style={({ pressed }) => [themedStyles.friendRow, pressed && themedStyles.friendRowPressed]}
        onPress={() =>
          router.push({
            pathname: "/chat/[friendId]",
            params: { friendId: item.id },
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${displayName}, ${item.status ? item.status : t(stateInfo.label)}`}
      >
        <View style={themedStyles.avatar}>
          {cardArt ? (
            <CachedImage source={{ uri: cardArt }} cacheId={`friend-card:${normalizeFriendCardId(item.presence?.playerCardId)}:${cardArt}`}
              recyclingKey={cardArt} style={themedStyles.avatar} contentFit="cover" accessible={false} />
          ) : <Text style={themedStyles.avatarText}>{displayName.slice(0, 1).toUpperCase()}</Text>}
          <View style={[themedStyles.statusDot, { backgroundColor: stateInfo.color }]} />
        </View>
        <View style={themedStyles.friendInfo}>
          <Text style={themedStyles.friendName} numberOfLines={1}>{displayName}</Text>
          <Text style={themedStyles.friendStatus}>{item.status ? item.status : t(stateInfo.label)}</Text>
        </View>
        {/* Icon trạng thái */}
        <AppIcon name={stateInfo.icon} size={18} color={stateInfo.color} decorative />
      </SignalPress>
    );
  };

  return (
    <View style={themedStyles.screen}>
      {searchVisible ? (
        <View style={themedStyles.searchBar}>
          <AppIcon name="friendSearch" size={22} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
          <TextInput
            testID="friends-search-input"
            autoFocus
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t("friends_page.search_placeholder")}
            placeholderTextColor={designTheme.COLORS.TEXT_SECONDARY}
            style={themedStyles.searchInput}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel={t("friends_page.search_placeholder")}
          />
          {searchQuery ? (
            <SignalPress
              testID="friends-search-clear"
              onPress={() => setSearchQuery("")}
              style={({ pressed }) => [
                themedStyles.clearSearchButton,
                pressed && themedStyles.friendRowPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t("friends_page.clear_search")}
            >
              <AppIcon name="close" size={20} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
            </SignalPress>
          ) : null}
        </View>
      ) : null}
      <FlatList
        data={visibleFriends}
        extraData={friendCards}
        keyExtractor={(item) => item.id}
        renderItem={renderFriend}
        contentContainerStyle={[
          themedStyles.listContent,
          visibleFriends.length === 0 && themedStyles.listContentEmpty,
        ]}
        ListEmptyComponent={
          <GlassCard variant="flat" style={themedStyles.emptyCard}>
            {normalizedSearchQuery ? (
              <>
                <AppIcon name="friendSearch" size={48} color={designTheme.COLORS.TEXT_SECONDARY} decorative />
                <Text style={themedStyles.emptyTitle}>{t("friends_page.search_empty_title")}</Text>
                <Text style={themedStyles.emptySubtitle}>
                  {t("friends_page.search_empty_subtitle", { query: searchQuery.trim() })}
                </Text>
              </>
            ) : loadingRoster || status === "connecting" ? (
              <>
                <ActivityIndicator animating color={designTheme.COLORS.ACCENT} size="large" />
                <Text style={themedStyles.loadingText}>{t("friends_page.loading")}</Text>
              </>
            ) : (
              <>
                <AppIcon
                  name={loadError ? "error" : "accountGroup"}
                  size={48}
                  color={designTheme.COLORS.TEXT_SECONDARY}
                  decorative
                />
                <Text style={themedStyles.emptyTitle}>
                  {loadError ?? t("friends_page.empty_title")}
                </Text>
                <Text style={themedStyles.emptySubtitle}>
                  {loadError
                    ? t("friends_page.connection_subtitle")
                    : t("friends_page.empty_subtitle")}
                </Text>
                {loadError ? (
                  <SignalPress
                    testID="friends-retry-button"
                    style={({ pressed }) => [
                      themedStyles.retryButton,
                      pressed && themedStyles.friendRowPressed,
                    ]}
                    onPress={retryFriends}
                    accessibilityRole="button"
                    accessibilityLabel={t("friends_page.retry")}
                  >
                    <Text style={themedStyles.retryButtonText}>{t("friends_page.retry")}</Text>
                  </SignalPress>
                ) : null}
              </>
            )}
          </GlassCard>
        }
        refreshControl={
          <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        alwaysBounceVertical
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

// ===== StyleSheet =====
const styles = createThemeValue((theme) => (StyleSheet.create({
  // Màn hình: nền tối
  screen: { flex: 1, backgroundColor: theme.COLORS.BACKGROUND },
  searchHeaderButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    minHeight: 52,
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 26,
    backgroundColor: theme.COLORS.SURFACE_MUTED,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    color: theme.COLORS.TEXT_PRIMARY,
    fontSize: 15,
  },
  clearSearchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: { marginTop: 12, color: theme.COLORS.TEXT_SECONDARY, fontSize: 14 },
  // Danh sách: padding ngang 20, trên 8, dưới 140
  listContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  listContentEmpty: { flexGrow: 1 },
  // Hàng bạn bè: hàng ngang, gap 12, có borderBottom
  friendRow: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.COLORS.BORDER },
  friendRowPressed: { backgroundColor: theme.COLORS.SURFACE_MUTED },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: theme.COLORS.SURFACE_MUTED },
  avatarText: { color: theme.COLORS.TEXT_PRIMARY, fontSize: 15, fontWeight: "800" },
  statusDot: { position: "absolute", right: -1, bottom: -1, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: theme.COLORS.BACKGROUND },
  friendInfo: { flex: 1 },
  friendName: { fontSize: 15, fontWeight: "700", color: theme.COLORS.TEXT_PRIMARY },
  friendStatus: { marginTop: 2, fontSize: 12, color: theme.COLORS.TEXT_SECONDARY },
  // Empty card
  emptyCard: { padding: 32, alignItems: "center", gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: theme.COLORS.TEXT_PRIMARY },
  emptySubtitle: { fontSize: 14, color: theme.COLORS.TEXT_SECONDARY, textAlign: "center", lineHeight: 20 },
  retryButton: { marginTop: 4, minHeight: 44, paddingHorizontal: 20, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: theme.COLORS.SIGNAL },
  retryButtonText: { color: theme.COLORS.ON_SIGNAL, fontSize: 14, fontWeight: "800" },
})));
