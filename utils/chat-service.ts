import { notifyOwnPresence } from "~/features/combat/live-rounds";
// Import Platform/NativeModules để gate chat trên web (thiếu TcpSockets)
import { NativeModules, Platform } from "react-native";
// Import XMPPClient để giao tiếp qua giao thức XMPP
import { XMPPClient } from "./xmpp-client";
// Import chat store (zustand) để quản lý trạng thái chat
import { useChatStore } from "./chat-store";
import { createRequestDeduper } from "./request-deduper";
// Import các hàm API Valorant liên quan đến chat
import {
  getPASToken,
  getPartyMucToken,
  getPlayerNames,
  getRiotClientConfig,
} from "./valorant-api";
// Import network profile để reconnect chỉ chạy khi có mạng (fix L6)
import { getNetworkProfile } from "./network";
// Import jwtDecode để decode JWT token
import { jwtDecode } from "jwt-decode";
// Import Buffer từ buffer để decode base64
import { Buffer } from "buffer";
import { sanitizeErrorForLog } from "~/utils/log-redaction";
import { captureFriendCardResponse } from "~/utils/friend-card-response-log";
import { parsePartyPresence } from "~/features/party/party-presence";
import { getSessionGeneration } from "~/utils/session-operations";

// Map các region -> chat host fallback (khi không lấy được từ server)
const fallbackChatHosts: Record<string, string> = {
  ap: "jp1.chat.si.riotgames.com",
  asia: "jp1.chat.si.riotgames.com",
  br: "br.chat.si.riotgames.com",
  br1: "br.chat.si.riotgames.com",
  eu: "euw1.chat.si.riotgames.com",
  kr: "kr1.chat.si.riotgames.com",
  kr1: "kr1.chat.si.riotgames.com",
  latam: "la1.chat.si.riotgames.com",
  na: "na2.chat.si.riotgames.com",
  na1: "na2.chat.si.riotgames.com",
};

// Instance duy nhất của XMPPClient
let xmppClientInstance: XMPPClient | null = null;
// Key để xác định danh sách bạn bè đang được resolve tên
let rosterNameResolveKey: string | null = null;
// Key của kết nối đang hoạt động (accessToken:entitlementsToken:region)
let activeConnectionKey: string | null = null;
let connectionRevision = 0;
export type PartyChatOwner = {
  accessToken: string; entitlementsToken: string; region: string; userId: string; partyId: string;
};
type PartyChatTarget = { key: string; connectionKey: string; owner: PartyChatOwner; generation: number; revision: number; isCurrent: () => boolean };
let partyChatRevision = 0;
let partyChatTarget: PartyChatTarget | null = null;
let confirmedPartyRoom: { target: PartyChatTarget; client: XMPPClient; revision: number; room: string; isCurrent: () => boolean } | null = null;
const connectionKeyFor = (accessToken: string, entitlementsToken: string, region?: string) => `${getSessionGeneration()}:${accessToken}:${entitlementsToken}:${region || ""}`;
// User ID hiện tại (đã normalize)
let currentUserId: string | null = null;
// Timer để thử lại resolve tên bạn bè
let rosterNameRetryTimer: ReturnType<typeof setTimeout> | null = null;
// Timer để thử kết nối lại
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
// Số lần đã thử kết nối lại
let reconnectAttempt = 0;
// Các connection key đang được khởi tạo, tránh tạo hai socket XMPP cùng lúc.
// FIX (M12): Map<connectionKey, Promise> thay cho Set — caller gọi trong lúc
// đang init sẽ AWAIT promise đang chạy thay vì return undefined im lặng.
const initializingConnectionKeys = new Map<string, Promise<void>>();
// Một lần focus có thể trùng với pull-to-refresh; dùng chung request đang chạy.
let rosterRefreshPromise: { key: string; promise: Promise<void> } | null = null;
// Tăng sau mỗi roster response, kể cả roster rỗng, để phân biệt response mới.
let rosterRevision = 0;
// Một effect có thể chạy lại khi party presence vừa tới, trong khi request MUC
// trước vẫn còn chờ. Chia sẻ đúng request đó để không bắn hai GET muctoken cho
// cùng một party/session.
const partyJoinRequests = createRequestDeduper<string>();

/**
 * Chuẩn hóa friend ID từ JID (Jabber ID) hoặc PUUID.
 * Loại bỏ resource và domain, chỉ lấy phần user ID.
 * @param jidOrId - JID hoặc ID cần chuẩn hóa
 * @returns string - ID đã chuẩn hóa (lowercase, trim)
 */
const normalizeFriendId = (jidOrId: string) =>
  jidOrId.split("/")[0].split("@")[0].trim().toLowerCase();
/**
 * Chuẩn hóa sender từ message trong party chat.
 * @param sender - Tên sender (có thể là JID)
 * @returns string - ID đã chuẩn hóa
 */
const normalizeRoomSender = (sender: string) => normalizeFriendId(sender.split("/").pop() || sender);
/**
 * Kiểm tra chuỗi có phải định dạng UUID không.
 * @param value - Chuỗi cần kiểm tra
 * @returns boolean - true nếu là UUID
 */
const looksLikeUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  );

/**
 * Xoá timer reconnect nếu đang chạy.
 */
function clearReconnectTimer() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

/**
 * Lên lịch thử kết nối lại sau một khoảng thời gian.
 * Sử dụng exponential backoff (2.5s, 5s, 10s, 20s) tối đa 30s.
 *
 * FIX (L6): thêm cap số lần thử liên tiếp (MAX_RECONNECT_ATTEMPTS) và check
 * kết nối mạng trước khi bắn — trước đây khi thiết bị offline, loop reconnect
 * bắn getPASToken + riotclientconfig + TCP attempt mỗi 30s vô hạn (tốn pin,
 * request thừa). Attempt được reset khi authenticate thành công hoặc khi
 * connectionKey đổi (session mới).
 */
const MAX_RECONNECT_ATTEMPTS = 8;

function scheduleReconnect(
  connectionKey: string,
  accessToken: string,
  entitlementsToken: string,
  region?: string,
  userId?: string
) {
  if (reconnectTimer || activeConnectionKey !== connectionKey) return;
  if (reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
    if (__DEV__) {
      console.warn("[XMPP] Reconnect suspended after max attempts");
    }
    return;
  }

  const delay = Math.min(30_000, 2500 * 2 ** reconnectAttempt);
  reconnectAttempt += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (activeConnectionKey !== connectionKey) return;
    // Chỉ reconnect khi thiết bị thực sự có mạng — offline thì bỏ lượt này,
    // sự kiện network-restored (AppWarmup) sẽ khởi tạo lại khi phù hợp.
    void getNetworkProfile()
      .then((network) => {
        if (!network.isConnected) return;
        if (activeConnectionKey !== connectionKey) return;
        return initChatService(accessToken, entitlementsToken, region, userId);
      })
      .catch(() => undefined);
  }, delay);
}

/**
 * Decode chuỗi base64 thành UTF-8.
 * @param value - Chuỗi base64 cần decode
 * @returns string - Chuỗi UTF-8 đã decode
 */
function decodeBase64Utf8(value: string) {
  return Buffer.from(value, "base64").toString("utf8");
}

/**
 * Trích xuất party ID từ chuỗi presence XMPP của Valorant.
 * Presence chứa XML với phần dữ liệu base64 trong thẻ <p>.
 * @param status - Chuỗi status từ presence
 * @returns string | null - Party ID hoặc null nếu không tìm thấy
 */
function getPartyIdFromPresence(status: string, subject: string, region?: string) {
  const presenceMatch = /<valorant[\s\S]*?<p>([\s\S]*?)<\/p>/.exec(status);
  if (!presenceMatch) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(presenceMatch[1])) return null;

  try {
    const payload = JSON.parse(decodeBase64Utf8(presenceMatch[1]));
    notifyOwnPresence({ subject, region, payload });
    const partyId =
      payload?.partyPresenceData?.partyId ||
      payload?.partyId ||
      null;
    return typeof partyId === "string" && partyId ? partyId : null;
  } catch (error) {
    if (__DEV__) {
      console.log("[XMPP] Failed to parse party presence", sanitizeErrorForLog(error));
    }
    return null;
  }
}

/**
 * Giải quyết host và region XMPP cho chat dựa trên PAS token và client config.
 * @param accessToken - Access token
 * @param entitlementsToken - Entitlements token
 * @param pasToken - PAS token
 * @returns Promise<{ host: string; xmppRegion: string }> - Host và region XMPP
 */
async function resolveChatHost(
  accessToken: string,
  entitlementsToken: string,
  pasToken: string
) {
  const clientConfig = await getRiotClientConfig(
    accessToken,
    entitlementsToken
  ).catch(() => null);
  const pasPayload = jwtDecode<{
    affinity?: string;
    affinities?: { chat?: string; live?: string; pbe?: string };
  }>(pasToken);

  const affinity =
    pasPayload.affinities?.chat ||
    pasPayload.affinity ||
    pasPayload.affinities?.live ||
    pasPayload.affinities?.pbe ||
    "na1";
  const configuredHost =
    clientConfig?.["chat.affinities"]?.[affinity] ||
    fallbackChatHosts[affinity];
  const host = configuredHost || (
    affinity.includes(".chat.si.riotgames.com")
      ? affinity
      : `${affinity}.chat.si.riotgames.com`
  );
  const xmppRegion =
    clientConfig?.["chat.affinity_domains"]?.[affinity] ||
    host.split(".chat.si.riotgames.com")[0];

  if (__DEV__) {
    console.log("[XMPP] Resolved chat affinity", {
      affinity,
      host,
      xmppRegion,
    });
  }

  return { host, xmppRegion };
}

/**
 * Public API: Khởi tạo dịch vụ chat (kết nối XMPP đến Riot).
 * Tạo XMPPClient mới, đăng ký các sự kiện, và connect.
 * Xử lý reconnect nếu kết nối thất bại.
 * @param accessToken - Access token
 * @param entitlementsToken - Entitlements token
 * @param region - Region (tuỳ chọn)
 * @param userId - User ID (tuỳ chọn)
 */
export async function initChatService(
  accessToken: string,
  entitlementsToken: string,
  region?: string,
  userId?: string
) {
  // FIX (web): chat XMPP cần raw TLS socket (react-native-tcp-socket) —
  // không khả dụng trên web. Fail nhanh KHÔNG schedule reconnect, nếu không
  // mọi screen vô tình chạm chat (friends/combat) sẽ gây vòng retry
  // "Initialization failed" vô nghĩa trong log web.
  if (
    Platform.OS === "web" ||
    !(NativeModules as { TcpSockets?: unknown }).TcpSockets
  ) {
    useChatStore.getState().setStatus("disconnected");
    const error = new Error("CHAT_UNSUPPORTED_PLATFORM");
    (error as { code?: string }).code = "CHAT_UNSUPPORTED_PLATFORM";
    throw error;
  }

  // Key xác định duy nhất một kết nối
  const connectionKey = connectionKeyFor(accessToken, entitlementsToken, region);
  const connectionChanged = activeConnectionKey !== connectionKey;
  if (userId) {
    currentUserId = normalizeFriendId(userId);
  }
  // Nếu cùng socket đang kết nối hoặc đã xác thực thì giữ lại. Trạng thái
  // disconnected/error phải dựng lại vì socket cũ không còn dùng được.
  const chatStatus = useChatStore.getState().status;
  if (
    xmppClientInstance &&
    activeConnectionKey === connectionKey &&
    (chatStatus === "connecting" || chatStatus === "authenticated")
  ) {
    return;
  }

  // FIX (M12): chia sẻ promise đang init thay vì bỏ qua im lặng. Trước đây
  // caller (vd ensureChatService) gọi trong lúc đang connecting sẽ nhận
  // `undefined` ngay, rồi thấy xmppClientInstance = null → throw
  // "Could not connect" trong khi connection thực tế đang được thiết lập.
  const inFlightInit = initializingConnectionKeys.get(connectionKey);
  if (inFlightInit) return inFlightInit;

  const initTask = (async () => {
    const revision = ++connectionRevision;
    const generation = getSessionGeneration();
    const ownsConnection = () => activeConnectionKey === connectionKey && connectionRevision === revision && generation === getSessionGeneration();
    clearReconnectTimer();
    if (connectionChanged) reconnectAttempt = 0;

    if (rosterNameRetryTimer) {
      clearTimeout(rosterNameRetryTimer);
      rosterNameRetryTimer = null;
    }
    rosterNameResolveKey = null;

    // Ngắt kết nối client cũ nếu có
    const previousClient = xmppClientInstance;
    xmppClientInstance = null;
    activeConnectionKey = connectionKey;
    confirmedPartyRoom = null;
    useChatStore.getState().setPartyChatRoom(null);
    previousClient?.disconnect();

    // Tham chiếu giữ riêng để catch có thể dọn socket mồ côi khi task này
    // đã bị một connection mới hơn thay thế quyền sở hữu (client được tạo
    // bên trong try nên catch không nhìn thấy biến `client`).
    let createdClient: XMPPClient | null = null;

    try {
      useChatStore.getState().setStatus("connecting");
      const pasToken = await getPASToken(accessToken);

      if (!pasToken) {
        throw new Error("Could not get PAS token for chat");
      }

      const { host, xmppRegion } = await resolveChatHost(
        accessToken,
        entitlementsToken,
        pasToken
      );

      if (!ownsConnection()) return;

      const client = new XMPPClient({
        rsoToken: accessToken,
        pasToken,
        entitlementsToken,
        host,
        xmppRegion,
      });
      createdClient = client;
      xmppClientInstance = client;
    // Hàm kiểm tra client hiện tại còn là active không
    const isActiveClient = () =>
      xmppClientInstance === client && ownsConnection();

    // Sự kiện: trạng thái kết nối thay đổi
    client.onStateChange = (state) => {
      if (!isActiveClient()) return;
      useChatStore.getState().setStatus(state);
      if (state === "authenticated") {
        reconnectAttempt = 0;
        clearReconnectTimer();
      } else if (state === "error") {
        scheduleReconnect(
          connectionKey,
          accessToken,
          entitlementsToken,
          region,
          userId
        );
      }
    };

    // Sự kiện: nhận danh sách bạn bè (roster)
    client.onRoster = (friends) => {
      if (!isActiveClient()) return;
      if (__DEV__ && process.env.EXPO_PUBLIC_VSHOP_CARD_RESPONSE_DEBUG === "1") {
        console.info("[friend-card-response]", JSON.stringify(captureFriendCardResponse("roster", { friends })));
      }
      rosterRevision += 1;
      const responseRevision = rosterRevision;
      const ownsRoster = () => isActiveClient() && rosterRevision === responseRevision;
      if (rosterNameRetryTimer) { clearTimeout(rosterNameRetryTimer); rosterNameRetryTimer = null; }
      const friendIds = friends.map((friend) => normalizeFriendId(friend.jid));
      useChatStore.getState().setFriends(
        friends.map((friend) => {
          const friendId = normalizeFriendId(friend.jid);
          const rosterName = friend.name?.trim();
          return {
            id: friendId,
            jid: friend.jid.split("/")[0],
            gameName:
              rosterName &&
              rosterName !== friendId &&
              !looksLikeUuid(rosterName)
                ? rosterName
                : "Unknown",
            tagLine: "",
            status: "",
            show: "offline",
          };
        })
      );

      // Resolve tên bạn bè từ API nếu có region
      if (region && friendIds.length > 0) {
        const resolveKey = `${connectionKey}:${responseRevision}:${friendIds
          .slice()
          .sort()
          .join(",")}`;
        if (rosterNameResolveKey !== resolveKey) {
          rosterNameResolveKey = resolveKey;
          void resolveRosterNames(
            accessToken,
            entitlementsToken,
            region,
            friendIds,
            ownsRoster
          ).then((resolved) => {
            if (!ownsRoster() || resolved || rosterNameResolveKey !== resolveKey) return;

            // Nếu chưa resolve được, thử lại sau 2.5s. Reset resolveKey TRƯỚC
            // khi retry để roster event đến trong lúc retry vẫn có thể
            // trigger một chu kỳ resolve mới (fix M13).
            rosterNameRetryTimer = setTimeout(() => {
              rosterNameRetryTimer = null;
              if (!ownsRoster()) return;
              if (rosterNameResolveKey === resolveKey) {
                rosterNameResolveKey = null;
              }
              void resolveRosterNames(
                accessToken,
                entitlementsToken,
                region,
                friendIds,
                ownsRoster
              );
            }, 2500);
          });
        }
      }
    };

    // Sự kiện: nhận presence (trạng thái online/offline/game)
    client.onPresence = (from, status, show, raw) => {
      if (!isActiveClient()) return;
      const fromUserId = normalizeFriendId(from);
      const friendMetadata = parsePartyPresence(raw);
      if (__DEV__ && process.env.EXPO_PUBLIC_VSHOP_CARD_RESPONSE_DEBUG === "1") {
        console.info("[friend-card-response]", JSON.stringify(captureFriendCardResponse("presence", { from, status, show, raw, parsed: friendMetadata })));
      }
      const partyId =
        currentUserId && fromUserId === currentUserId
          ? getPartyIdFromPresence(raw, fromUserId, region)
          : null;
      if (partyId) {
        if (__DEV__ && useChatStore.getState().currentPartyId !== partyId) {
          console.log("[XMPP] Presence party id", partyId);
        }
        useChatStore.getState().setCurrentPartyId(partyId);
      }
      useChatStore
        .getState()
        .updateFriendPresence(normalizeFriendId(from), status, show, friendMetadata);
    };

    // Sự kiện: nhận tin nhắn từ bạn bè
    client.onMessage = (message) => {
      if (!isActiveClient()) return;
      const fromId = normalizeFriendId(message.from);
      const toId = normalizeFriendId(message.to);
      const sentByCurrentUser = Boolean(currentUserId && fromId === currentUserId);
      const friendId = sentByCurrentUser ? toId : fromId;

      if (!friendId) return;

      useChatStore.getState().addMessage(friendId, {
        id: message.id,
        from: sentByCurrentUser ? "me" : friendId,
        to: sentByCurrentUser ? friendId : "me",
        body: message.body,
        timestamp: message.timestamp,
      });
    };

    // Sự kiện: nhận tin nhắn từ party chat
    client.onGroupMessage = (room, from, body, metadata) => {
      if (!isActiveClient()) return;
      const senderId = normalizeRoomSender(from);
      useChatStore.getState().addPartyMessage(room, {
        id: metadata?.id || `${room}:${senderId}:${Date.now()}:${Math.random().toString(36).slice(2)}`,
        from: senderId === currentUserId ? "me" : senderId,
        to: room,
        body,
        timestamp: metadata?.timestamp ?? Date.now(),
      }, { reconcilePendingByBody: !metadata?.isDelayed, confirmedId: metadata?.id });
    };

      client.connect();
    } catch (error) {
      // Chat retries with exponential backoff and session recovery may replace
      // stale credentials shortly afterwards. Avoid an intrusive LogBox error
      // for this recoverable state while keeping the failure visible in logs.
      if (__DEV__) console.log("[XMPP] Initialization failed; retry scheduled", sanitizeErrorForLog(error));
      // FIX (F3): task init cũ thất bại KHÔNG được clobber trạng thái của
      // connection mới hơn — trước đây nó ghi đè activeConnectionKey, ép
      // status "error" và lên lịch reconnect bằng credential cũ, khiến task
      // mới (đang kết nối tốt) tự hủy ở guard post-await. Giờ đây: chỉ đụng
      // global/status khi key này vẫn đang giữ quyền; ngược lại chỉ ngắt
      // socket mồ côi do task này tạo ra (nếu có).
      if (!ownsConnection()) {
        createdClient?.disconnect();
        return;
      }
      useChatStore.getState().setStatus("error");
      scheduleReconnect(
        connectionKey,
        accessToken,
        entitlementsToken,
        region,
        userId
      );
    }
  })();

  // Đăng ký promise rồi mới await: các caller song song gọi initChatService
  // với cùng connectionKey sẽ AWAIT đúng promise này (fix M12). Outer finally
  // xóa key với identity check — an toàn khi init mới đã đăng ký trước đó.
  initializingConnectionKeys.set(connectionKey, initTask);
  try {
    await initTask;
  } finally {
    if (initializingConnectionKeys.get(connectionKey) === initTask) {
      initializingConnectionKeys.delete(connectionKey);
    }
  }
}

/**
 * Public API: Đảm bảo dịch vụ chat đã được khởi tạo và kết nối.
 * Ném lỗi nếu không thể kết nối.
 * @param accessToken - Access token
 * @param entitlementsToken - Entitlements token
 * @param region - Region (tuỳ chọn)
 * @param userId - User ID (tuỳ chọn)
 */
export async function ensureChatService(
  accessToken: string,
  entitlementsToken: string,
  region?: string,
  userId?: string
) {
  await initChatService(accessToken, entitlementsToken, region, userId);
  if (!xmppClientInstance || useChatStore.getState().status === "error") {
    throw new Error("Could not connect to Riot chat service");
  }
}

/**
 * Chờ cho đến khi chat được xác thực (authenticated).
 * Timeout sau timeoutMs mili giây.
 * @param timeoutMs - Thời gian chờ tối đa (mặc định 15s)
 */
async function waitForChatAuthentication(timeoutMs = 15_000, isCurrent: () => boolean = () => true) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (!isCurrent()) throw new Error("Riot chat request is no longer current");
    const status = useChatStore.getState().status;
    if (status === "authenticated") return;
    if (status === "error") {
      throw new Error("Could not connect to Riot chat service");
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error("Riot chat connection timed out. Please refresh party chat.");
}

/**
 * Chờ roster phản hồi sau khi gửi IQ requestRoster. rosterRevision tăng sau
 * MỖI roster response (kể cả rỗng) nên hàm phân biệt được response mới với
 * roster cũ đã có trong store.
 * @param {number} previousRevision - Giá trị revision chụp trước khi gửi request
 * @param {number} [timeoutMs] - Thời gian chờ tối đa (mặc định 10s)
 * @throws Error nếu chat ngắt kết nối giữa chừng hoặc quá thời gian chờ
 */
async function waitForRosterRevision(
  previousRevision: number,
  timeoutMs = 10_000,
  isCurrent: () => boolean = () => true
) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    if (!isCurrent()) throw new Error("Riot friends request is no longer current");
    if (rosterRevision > previousRevision) return;
    const status = useChatStore.getState().status;
    if (status === "error" || status === "disconnected") {
      throw new Error("Riot chat disconnected while loading friends");
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error("Riot friends list request timed out");
}

/**
 * Kết nối chat nếu cần rồi luôn yêu cầu roster mới từ Riot. Hàm này được gọi
 * khi màn Bạn bè nhận focus và khi người dùng kéo để refresh.
 */
export async function refreshFriendsRoster({
  accessToken,
  entitlementsToken,
  region,
  userId,
}: {
  accessToken: string;
  entitlementsToken: string;
  region: string;
  userId: string;
}) {
  const key = connectionKeyFor(accessToken, entitlementsToken, region);
  if (rosterRefreshPromise?.key === key) return rosterRefreshPromise.promise;

  const refreshTask = (async () => {
    await initChatService(accessToken, entitlementsToken, region, userId);
    let client = xmppClientInstance;
    let revision = connectionRevision;
    const isCurrent = () => activeConnectionKey === key && xmppClientInstance === client && connectionRevision === revision &&
      key === connectionKeyFor(accessToken, entitlementsToken, region);
    await waitForChatAuthentication(15_000, isCurrent);

    let previousRevision = rosterRevision;
    let requested = client?.requestRoster() ?? false;

    // Socket có thể chết mà state chưa kịp cập nhật. Đánh dấu lỗi để
    // initChatService dựng client mới rồi thử đúng một lần nữa.
    if (!requested) {
      useChatStore.getState().setStatus("error");
      await initChatService(accessToken, entitlementsToken, region, userId);
      client = xmppClientInstance;
      revision = connectionRevision;
      await waitForChatAuthentication(15_000, isCurrent);
      previousRevision = rosterRevision;
      requested = client?.requestRoster() ?? false;
    }

    if (!requested) {
      throw new Error("Could not request Riot friends list");
    }

    await waitForRosterRevision(previousRevision, 10_000, isCurrent);
  })();

  const request = { key, promise: refreshTask };
  rosterRefreshPromise = request;
  try {
    await refreshTask;
  } finally {
    if (rosterRefreshPromise === request) {
      rosterRefreshPromise = null;
    }
  }
}

/**
 * Public API: Theo dõi presence của party hiện tại.
 * Đảm bảo chat service đã được kết nối.
 * @param params - Object chứa accessToken, entitlementsToken, region, userId
 */
export async function watchOwnPartyPresence({
  accessToken,
  entitlementsToken,
  region,
  userId,
}: {
  accessToken: string;
  entitlementsToken: string;
  region: string;
  userId: string;
}) {
  currentUserId = normalizeFriendId(userId);
  await ensureChatService(accessToken, entitlementsToken, region, userId);
}

/**
 * Resolve tên hiển thị (GameName) cho danh sách bạn bè từ API Valorant.
 * Chia danh sách thành các chunk 50 người để tránh quá tải API.
 * @param accessToken - Access token
 * @param entitlementsToken - Entitlements token
 * @param region - Region
 * @param friendIds - Danh sách friend IDs
 * @returns Promise<boolean> - true nếu resolve thành công
 */
async function resolveRosterNames(
  accessToken: string,
  entitlementsToken: string,
  region: string,
  friendIds: string[],
  isCurrent: () => boolean
) {
  try {
    if (!isCurrent()) return false;
    // Loại bỏ các ID trùng lặp
    const seenFriendIds = new Set<string>();
    const uniqueFriendIds: string[] = [];
    for (const value of friendIds) {
      const friendId = normalizeFriendId(value);
      if (friendId && !seenFriendIds.has(friendId)) {
        seenFriendIds.add(friendId);
        uniqueFriendIds.push(friendId);
      }
    }

    // Name Service hỗ trợ nhiều PUUID trong cùng request. Gửi toàn bộ roster
    // qua resolver dùng chung để chỉ tạo một request và tái sử dụng cache cho
    // match details/combat session/chat.
    const names = await getPlayerNames(
      accessToken,
      entitlementsToken,
      uniqueFriendIds,
      region
    );
    if (!isCurrent()) return false;

    // Cập nhật tên bạn bè trong store
    useChatStore.getState().updateFriendNames(
      names.map((name) => ({
        id: normalizeFriendId(name.Subject),
        gameName: name.GameName || "Unknown",
        tagLine: name.TagLine || "",
      }))
    );
    return names.length > 0;
  } catch (error) {
    // FIX (M13): GIỮ NGUYÊN rosterNameResolveKey khi lỗi. Trước đây catch
    // null nó đi, khiến predicate retry trong onRoster
    // (`resolved || rosterNameResolveKey !== resolveKey`) luôn thoát sớm →
    // timer retry không bao giờ được lên lịch → toàn bộ bạn bè kẹt "Unknown"
    // chỉ vì 1 lỗi mạng transient. Key được reset trong callback retry để
    // roster event kế tiếp có thể trigger lại nếu cần.
    if (__DEV__) {
      console.log("[XMPP] Failed to resolve roster names", sanitizeErrorForLog(error));
    }
    return false;
  }
}

/**
 * Public API: Gửi tin nhắn chat đến một bạn bè.
 * @param toId - ID của người nhận
 * @param message - Nội dung tin nhắn
 * @throws Error nếu chat chưa kết nối
 */
export function sendChatMessage(toId: string, message: string) {
  const friendId = normalizeFriendId(toId);
  const friend = useChatStore.getState().friends[friendId];

  if (
    !xmppClientInstance ||
    useChatStore.getState().status !== "authenticated"
  ) {
    throw new Error("Riot chat is not connected yet");
  }

  const sent = xmppClientInstance.sendMessage(friend?.jid || friendId, message);
  if (!sent) {
    throw new Error("Could not write the message to Riot chat");
  }

  useChatStore.getState().addMessage(friendId, {
    id: sent.id,
    from: "me",
    to: friendId,
    body: message,
    timestamp: sent.timestamp,
  });
}

/**
 * Public API: Yêu cầu lịch sử chat với một bạn bè.
 * @param toId - ID của bạn bè
 * @returns boolean - true nếu request được gửi thành công
 */
export function requestChatHistory(toId: string) {
  const friendId = normalizeFriendId(toId);
  const friend = useChatStore.getState().friends[friendId];

  if (
    !xmppClientInstance ||
    useChatStore.getState().status !== "authenticated"
  ) {
    return false;
  }

  return xmppClientInstance.requestMessageHistory(friend?.jid || friendId);
}

/**
 * Public API: Tham gia phòng chat party (XMPP MUC).
 * Lấy MUC token, chờ xác thực, và join room.
 * @param params - Object chứa accessToken, entitlementsToken, region, partyId, userId, roomName
 * @returns Promise<string> - Tên phòng đã join
 */
export async function joinPartyXmppChat({
  accessToken,
  entitlementsToken,
  region,
  partyId,
  userId,
  roomName,
  isCurrent = () => true,
}: {
  accessToken: string;
  entitlementsToken: string;
  region: string;
  partyId: string;
  userId: string;
  roomName?: string | null;
  isCurrent?: () => boolean;
}) {
  if (!isCurrent()) throw new Error("Party chat request is no longer current");
  currentUserId = normalizeFriendId(userId);
  const connectionKey = connectionKeyFor(accessToken, entitlementsToken, region);
  const requestKey = `${connectionKey}:${normalizeFriendId(userId)}:${partyId}:${roomName ?? ""}`;
  if (partyChatTarget?.key !== requestKey || partyChatTarget.generation !== getSessionGeneration() || !partyChatTarget.isCurrent()) {
    partyChatTarget = { key: requestKey, connectionKey, owner: { accessToken, entitlementsToken, region, userId, partyId }, generation: getSessionGeneration(), revision: ++partyChatRevision, isCurrent };
    confirmedPartyRoom = null;
    useChatStore.getState().setPartyChatRoom(null);
  }
  const target = partyChatTarget;
  const ownsTarget = () => partyChatTarget === target && target.generation === getSessionGeneration() && isCurrent();
  return partyJoinRequests.run(`${requestKey}:${target.revision}`, async () => {
    await ensureChatService(accessToken, entitlementsToken, region, userId);
    const client = xmppClientInstance;
    const revision = connectionRevision;
    const ownsClient = () => ownsTarget() && activeConnectionKey === connectionKey && xmppClientInstance === client && connectionRevision === revision;
    if (!client || !ownsClient()) throw new Error("Party chat request is no longer current");

    const chatState = useChatStore.getState();
    if (
      roomName &&
      chatState.partyChatRoom === roomName &&
      chatState.status === "authenticated" && confirmedPartyRoom?.target === target && confirmedPartyRoom.client === client && confirmedPartyRoom.isCurrent()
    ) {
      return roomName;
    }

    if (__DEV__) {
      console.log("[XMPP] Joining party chat", {
        partyId,
        region,
        roomName,
      });
    }

    // Lấy MUC token và chờ xác thực song song.
    const [mucToken] = await Promise.all([
      getPartyMucToken(accessToken, entitlementsToken, region, partyId),
      waitForChatAuthentication(15_000, ownsClient),
    ]);
    if (!ownsClient()) throw new Error("Party chat request is no longer current");
    const room = mucToken?.Room || roomName;
    if (!mucToken?.Token) {
      throw new Error(`Could not get party chat token for party ${partyId}`);
    }
    if (!room) {
      throw new Error("Could not join party chat room");
    }

    if (useChatStore.getState().status !== "authenticated") {
      throw new Error("Party chat connection is not available");
    }

    if (!client.joinRoom(room, mucToken.Token, userId)) throw new Error("Could not write party chat room join");
    confirmedPartyRoom = { target, client, revision, room, isCurrent: ownsClient };
    useChatStore.getState().setPartyChatRoom(room);
    return room;
  });
}

/**
 * Public API: Gửi tin nhắn đến party chat (XMPP MUC).
 * @param message - Nội dung tin nhắn
 * @throws Error nếu phòng chat chưa kết nối
 */
export function sendPartyXmppMessage(message: string, expected: PartyChatOwner & { roomName: string }) {
  const chatState = useChatStore.getState();
  const room = chatState.partyChatRoom;
  const body = message.trim();
  if (!body) return;
  const confirmed = confirmedPartyRoom;
  if (!confirmed || !confirmed.isCurrent() || confirmed.client !== xmppClientInstance || confirmed.revision !== connectionRevision ||
    confirmed.target !== partyChatTarget || confirmed.target.owner.partyId !== expected.partyId ||
    confirmed.target.connectionKey !== connectionKeyFor(expected.accessToken, expected.entitlementsToken, expected.region) ||
    normalizeFriendId(confirmed.target.owner.userId) !== normalizeFriendId(expected.userId) ||
    room !== confirmed.room || room !== expected.roomName || chatState.status !== "authenticated") {
    throw new Error("Party chat room is not connected");
  }

  const sent = confirmed.client.sendGroupMessage(confirmed.room, body);
  if (!sent) {
    throw new Error("Could not send message to party chat");
  }

  useChatStore.getState().addPartyMessage(confirmed.room, {
    id: sent.id,
    from: "me",
    to: confirmed.room,
    body,
    timestamp: sent.timestamp,
    pending: true,
  });
}

/**
 * Public API: Ngắt kết nối dịch vụ chat hoàn toàn.
 * Xoá tất cả timer, ngắt kết nối XMPP.
 *
 * FIX (H8): mặc định KHÔNG còn reset chat store (friends/messages). Trước đây
 * mỗi lần token được renew (~1h/lần), AppWarmup cleanup gọi hàm này và
 * `resetChatSession()` xoá sạch hội thoại + danh sách bạn bè giữa chừng —
 * user đang đọc chat thì màn hình trống rỗng cho tới khi roster resolve lại.
 * Socket/connection state (module-level) luôn được dọn vì chúng gắn với token.
 *
 * @param options.keepSessionData - true: chỉ ngắt socket, giữ nguyên dữ liệu
 *   chat trong store (dùng khi RENEW token cùng account). false/undefined:
 *   reset toàn bộ store (đổi account, đăng xuất, vào /reauth).
 */
export function disconnectChatService(options?: {
  keepSessionData?: boolean;
}) {
  connectionRevision += 1;
  partyChatTarget = null;
  confirmedPartyRoom = null;
  initializingConnectionKeys.clear();
  useChatStore.getState().setPartyChatRoom(null);
  clearReconnectTimer();
  reconnectAttempt = 0;
  if (rosterNameRetryTimer) {
    clearTimeout(rosterNameRetryTimer);
    rosterNameRetryTimer = null;
  }
  if (xmppClientInstance) {
    xmppClientInstance.disconnect();
    xmppClientInstance = null;
  }
  activeConnectionKey = null;
  rosterNameResolveKey = null;
  rosterRefreshPromise = null;
  partyJoinRequests.clear();
  currentUserId = null;
  // FIX (F4): khi giữ dữ liệu phiên (renew token cùng account), rosterRevision
  // phải giữ đơn điệu — reset về 0 khiến một refreshFriendsRoster đang chờ
  // (previousRevision = N > 0) không bao giờ thấy revision mới lớn hơn, chờ
  // đủ 10s rồi báo lỗi timeout dù connection đã hồi phục.
  if (options?.keepSessionData) {
    // Báo "disconnected" để waiter fail-fast vào documented re-init path
    // thay vì nhìn status "authenticated" với socket đã chết.
    useChatStore.getState().setStatus("disconnected");
  } else {
    rosterRevision = 0;
    useChatStore.getState().resetChatSession();
  }
}
