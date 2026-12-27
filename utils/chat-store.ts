// Import hàm create từ zustand để tạo store
import { create } from "zustand";
import type { PartyPresence } from "~/features/party/party-presence";

// Interface định nghĩa cấu trúc một tin nhắn chat
export interface ChatMessage {
  id: string;        // ID duy nhất của tin nhắn
  from: string;      // Người gửi ("me" hoặc friend ID)
  to: string;        // Người nhận ("me" hoặc friend ID)
  body: string;      // Nội dung tin nhắn
  timestamp: number; // Thời gian gửi (Unix timestamp ms)
  pending?: boolean; // Local optimistic party message awaiting its server echo.
}

// Zustand selectors must return a stable snapshot when no messages exist.
// Reusing this constant avoids an infinite useSyncExternalStore render loop.
export const EMPTY_CHAT_MESSAGES: readonly ChatMessage[] = Object.freeze([]);

// Trần số tin nhắn giữ trong memory cho mỗi hội thoại/phòng party (fix L16).
// Store không persist nên chỉ ảnh hưởng RAM của session; 500 tin là dư sức
// cho một phiên chat dài mà không phình vô hạn.
const MAX_MESSAGES_PER_CHAT = 500;

// Interface định nghĩa cấu trúc một người bạn trong danh bạ
export interface ChatFriend {
  id: string;       // Riot PUUID
  gameName: string; // Tên hiển thị trong game
  tagLine: string;  // Tag line (VD: #NA1)
  status: string;   // Trạng thái (VD: "Valorant", "Mobile",...)
  show: string;     // Trạng thái online: "online", "dnd", "chat", "away", "offline"
  jid?: string;     // Jabber ID (XMPP)
  presence?: PartyPresence;
}

// Interface định nghĩa toàn bộ state và actions của chat store
interface ChatState {
  // Trạng thái kết nối chat
  status: "disconnected" | "connecting" | "authenticated" | "error";
  // Danh sách bạn bè (key là friend ID đã normalize)
  friends: Record<string, ChatFriend>;
  // Tin nhắn riêng tư (key là friend ID, value là mảng ChatMessage)
  messages: Record<string, ChatMessage[]>;
  // Presence đang chờ xử lý (khi friend chưa có trong danh sách)
  pendingPresence: Record<string, { status: string; show: string; presence?: PartyPresence }>;
  // Phòng party chat hiện tại (null nếu chưa tham gia)
  partyChatRoom: string | null;
  // Party ID hiện tại từ presence
  currentPartyId: string | null;
  // Tin nhắn party chat (key là room name)
  partyMessages: Record<string, ChatMessage[]>;

  // Actions
  setStatus: (status: "disconnected" | "connecting" | "authenticated" | "error") => void;
  setFriends: (friends: ChatFriend[]) => void;
  updateFriendNames: (names: { id: string; gameName: string; tagLine: string }[]) => void;
  updateFriendPresence: (id: string, status: string, show: string, presence?: PartyPresence) => void;
  addMessage: (friendId: string, message: ChatMessage) => void;
  setPartyChatRoom: (room: string | null) => void;
  setCurrentPartyId: (partyId: string | null) => void;
  addPartyMessage: (room: string, message: ChatMessage, options?: { reconcilePendingByBody?: boolean; confirmedId?: string }) => void;
  resetChatSession: () => void;
}

/**
 * Chuẩn hóa chat ID: loại bỏ resource và domain, lower case.
 * @param value - ID cần chuẩn hóa
 * @returns string - ID đã chuẩn hóa
 */
const normalizeChatId = (value: string) =>
  value.split("/")[0].split("@")[0].trim().toLowerCase();

// Static display identity survives reconnect within this account's friend cache.
// Availability/activity always comes from the latest stanza, never cached state.
function mergeFriendPresence(previous: PartyPresence | undefined, next?: PartyPresence, offline = false): PartyPresence | undefined {
  const playerCardId = (offline ? undefined : next?.playerCardId) ?? previous?.playerCardId;
  const accountLevel = (offline ? undefined : next?.accountLevel) ?? previous?.accountLevel;
  const sessionLoopState = offline ? undefined : next?.sessionLoopState;
  const isIdle = !offline && typeof next?.isIdle === "boolean" ? next.isIdle : undefined;
  if (!playerCardId && accountLevel === undefined && !sessionLoopState && isIdle === undefined) return undefined;
  return {
    ...(playerCardId ? { playerCardId } : {}),
    ...(accountLevel !== undefined ? { accountLevel } : {}),
    ...(sessionLoopState ? { sessionLoopState } : {}),
    ...(isIdle !== undefined ? { isIdle } : {}),
  };
}

// Tạo zustand store cho chat
export const useChatStore = create<ChatState>((set) => ({
  // State mặc định
  status: "disconnected",
  friends: {},
  messages: {},
  pendingPresence: {},
  partyChatRoom: null,
  currentPartyId: null,
  partyMessages: {},

  // Cập nhật trạng thái kết nối
  setStatus: (status) => set((state) => status === "authenticated" ? { status } : {
    status,
    // Cached names/messages survive token renewal; availability must come from the new connection.
    friends: Object.fromEntries(Object.entries(state.friends).map(([id, friend]) => [id, { ...friend, status: "", show: "offline", presence: mergeFriendPresence(friend.presence, undefined, true) }])),
    pendingPresence: {},
  }),

  // Thiết lập danh sách bạn bè, giữ lại gameName và presence từ state cũ nếu có
  setFriends: (friends) =>
    set((state) => {
      const nextFriends: Record<string, ChatFriend> = {};

      for (const friend of friends) {
        const friendId = normalizeChatId(friend.id);
        const existing = state.friends[friendId];
        const pendingPresence = state.pendingPresence[friendId];
        nextFriends[friendId] = {
          ...friend,
          id: friendId,
          gameName:
            existing?.gameName && existing.gameName !== "Unknown"
              ? existing.gameName
              : friend.gameName,
          tagLine: existing?.tagLine || friend.tagLine,
          status: pendingPresence?.status ?? existing?.status ?? friend.status,
          show: pendingPresence?.show ?? existing?.show ?? friend.show,
          presence: pendingPresence
            ? mergeFriendPresence(existing?.presence ?? friend.presence, pendingPresence.presence)
            : existing?.presence ?? friend.presence,
        };
      }

      return { friends: nextFriends, pendingPresence: {} };
    }),

  // Cập nhật tên hiển thị của bạn bè (GameName, TagLine)
  updateFriendNames: (names) =>
    set((state) => {
      const nextFriends = { ...state.friends };

      for (const name of names) {
        const friendId = normalizeChatId(name.id);
        nextFriends[friendId] = {
          ...(nextFriends[friendId] || {
            id: friendId,
            status: "",
            show: "offline",
          }),
          gameName: name.gameName,
          tagLine: name.tagLine,
        };
      }

      return { friends: nextFriends };
    }),

  // Cập nhật presence (trạng thái online) của một bạn bè
  // Nếu friend chưa có trong danh sách, lưu vào pendingPresence
  updateFriendPresence: (id, status, show, presence) =>
    set((state) => {
      const friendId = normalizeChatId(id);
      const friend = state.friends[friendId];

      if (!friend) {
        return {
          pendingPresence: {
            ...state.pendingPresence,
            [friendId]: { status, show, presence: mergeFriendPresence(state.pendingPresence[friendId]?.presence, presence, show === "offline") },
          },
        };
      }

      return {
        friends: {
          ...state.friends,
          [friendId]: {
            ...friend,
            status,
            show,
            presence: mergeFriendPresence(friend.presence, presence, show === "offline"),
          },
        },
      };
    }),

  // Thêm tin nhắn vào lịch sử chat (kiểm tra trùng lặp trước khi thêm)
  // Sắp xếp tin nhắn theo thời gian tăng dần.
  //
  // FIX (L16): heuristic dedup "cùng from + body trong 2s" trước đây áp cho
  // CẢ tin gửi đi — tin outgoing có ID duy nhất (xmpp message id) nên gửi 2
  // tin giống nhau trong 2s là hợp lệ nhưng tin thứ 2 bị nuốt. Giờ heuristic
  // thời gian chỉ áp dụng cho tin INCOMING (echo/Ngâu gửi trùng từ server);
  // tin outgoing chỉ dedup theo ID chính xác.
  addMessage: (friendId, message) =>
    set((state) => {
      const normalizedFriendId = normalizeChatId(friendId);
      const currentMessages = state.messages[normalizedFriendId] || [];
      const isOutgoing = message.from === "me";
      // Kiểm tra trùng lặp: cùng ID, hoặc (incoming) cùng nội dung trong 2 giây
      const isDuplicate = currentMessages.some(
        (item) =>
          item.id === message.id ||
          (!isOutgoing &&
            item.from === message.from &&
            item.body === message.body &&
            Math.abs(item.timestamp - message.timestamp) < 2000)
      );

      if (isDuplicate) return state;

      // Cap số tin/lượt hội thoại để memory không phình vô hạn (session-scoped)
      const nextMessages = [...currentMessages, message].sort(
        (left, right) => left.timestamp - right.timestamp
      );

      return {
        messages: {
          ...state.messages,
          [normalizedFriendId]: nextMessages.slice(-MAX_MESSAGES_PER_CHAT),
        },
      };
    }),

  // Thiết lập phòng party chat hiện tại
  setPartyChatRoom: (room) => set({ partyChatRoom: room }),

  // Thiết lập party ID hiện tại
  setCurrentPartyId: (partyId) => set({ currentPartyId: partyId }),

  // Thêm tin nhắn vào party chat (kiểm tra trùng lặp)
  // FIX (L16): sort theo timestamp sau khi append (trước đây giữ thứ tự arrival
  // nên tin đến lệch thứ tự sẽ hiển thị sai trật tự) + cap số tin/phòng.
  addPartyMessage: (room, message, options) =>
    set((state) => {
      const currentMessages = state.partyMessages[room] || [];
      const isOutgoing = message.from === "me";
      if (isOutgoing && !message.pending) {
        const exact = currentMessages.findIndex((item) => item.id === message.id);
        const pendingIndex = exact >= 0 ? exact : options?.reconcilePendingByBody
          ? currentMessages.findIndex((item) => item.pending && item.from === "me" && item.body === message.body && Math.abs(item.timestamp - message.timestamp) < 30_000)
          : -1;
        if (pendingIndex >= 0 && currentMessages[pendingIndex].pending) {
          return { partyMessages: { ...state.partyMessages, [room]: currentMessages.map((item, index) => index === pendingIndex ? { ...item, id: options?.confirmedId ?? item.id, pending: false } : item) } };
        }
      }
      const isDuplicate = currentMessages.some(
        (item) =>
          item.id === message.id ||
          (!isOutgoing &&
            item.from === message.from &&
            item.body === message.body &&
            Math.abs(item.timestamp - message.timestamp) < 2000)
      );

      if (isDuplicate) return state;

      const nextMessages = [...currentMessages, message].sort(
        (left, right) => left.timestamp - right.timestamp
      );

      return {
        partyMessages: {
          ...state.partyMessages,
          [room]: nextMessages.slice(-MAX_MESSAGES_PER_CHAT),
        },
      };
    }),

  // Reset toàn bộ session chat về trạng thái ban đầu
  resetChatSession: () =>
    set({
      status: "disconnected",
      friends: {},
      messages: {},
      pendingPresence: {},
      partyChatRoom: null,
      currentPartyId: null,
      partyMessages: {},
    }),
}));
