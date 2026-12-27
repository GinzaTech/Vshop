import { NativeModules } from "react-native";
import { XMPPClient } from "~/utils/xmpp-client";
import { useChatStore } from "~/utils/chat-store";
import {
  disconnectChatService,
  initChatService,
  joinPartyXmppChat,
  refreshFriendsRoster,
  sendPartyXmppMessage,
} from "~/utils/chat-service";
import { getPASToken, getPartyMucToken, getPlayerNames } from "~/utils/valorant-api";
import { invalidateSessionOperations } from "~/utils/session-operations";

jest.mock("~/utils/xmpp-client", () => ({ XMPPClient: jest.fn() }));
jest.mock("~/utils/valorant-api", () => ({
  getPASToken: jest.fn(async () => "fixture-pas"),
  getRiotClientConfig: jest.fn(async () => null),
  getPartyMucToken: jest.fn(),
  getPlayerNames: jest.fn(),
}));
jest.mock("jwt-decode", () => ({ jwtDecode: () => ({ affinity: "ap" }) }));
jest.mock("~/utils/network", () => ({ getNetworkProfile: async () => ({ isConnected: true }) }));
jest.mock("~/utils/log-redaction", () => ({ sanitizeErrorForLog: () => ({}) }));

type RoomReceipt = { Room: string; Token: string };
type FakeClient = {
  connect: jest.Mock;
  disconnect: jest.Mock;
  joinRoom: jest.Mock;
  sendGroupMessage: jest.Mock;
  requestRoster: jest.Mock;
  onStateChange?: (state: "authenticated") => void;
  onRoster?: (friends: { jid: string; name: string }[]) => void;
  onGroupMessage?: (room: string, from: string, body: string, metadata?: { id?: string; timestamp: number; isDelayed?: boolean }) => void;
};
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((accept) => { resolve = accept; });
  return { promise, resolve };
};
const flush = async () => { for (let count = 0; count < 12; count += 1) await Promise.resolve(); };
const account = (id: string) => ({ accessToken: `access-${id}`, entitlementsToken: `ent-${id}`, region: "ap", userId: id });
const own = account("self");
let clients: FakeClient[];
const client = () => clients[clients.length - 1];
async function connect(owner = own) {
  await initChatService(owner.accessToken, owner.entitlementsToken, owner.region, owner.userId);
}
async function join(partyId = "party") {
  jest.mocked(getPartyMucToken).mockResolvedValue({ Room: `${partyId}-room`, Token: "fixture-muc" } as Awaited<ReturnType<typeof getPartyMucToken>>);
  return joinPartyXmppChat({ ...own, partyId });
}

beforeEach(() => {
  clients = [];
  jest.mocked(getPartyMucToken).mockReset();
  jest.mocked(getPASToken).mockReset().mockResolvedValue("fixture-pas");
  Object.defineProperty(NativeModules, "TcpSockets", { configurable: true, value: {} });
  jest.mocked(XMPPClient).mockImplementation(() => {
    const fixture: FakeClient = {
      connect: jest.fn(() => fixture.onStateChange?.("authenticated")),
      disconnect: jest.fn(),
      joinRoom: jest.fn(() => true),
      requestRoster: jest.fn(() => true),
      sendGroupMessage: jest.fn((_room: string, _body: string) => ({ id: `sent-${fixture.sendGroupMessage.mock.calls.length}`, timestamp: Date.now() })),
    };
    clients.push(fixture);
    return fixture as unknown as XMPPClient;
  });
  jest.mocked(getPlayerNames).mockResolvedValue([]);
});
afterEach(() => { disconnectChatService(); jest.restoreAllMocks(); });

describe("chat async ownership", () => {
  it("reconnects after generation changes even when the credentials are unchanged", async () => {
    await connect();
    invalidateSessionOperations();
    await connect();
    expect(clients).toHaveLength(2);
  });

  it("does not revive an old initialization after disconnect/reconnect with identical credentials", async () => {
    const pas = deferred<Awaited<ReturnType<typeof getPASToken>>>();
    jest.mocked(getPASToken).mockReturnValueOnce(pas.promise);
    const obsolete = connect();
    disconnectChatService();
    await connect();
    pas.resolve("old-pas");
    await obsolete;
    expect(clients).toHaveLength(1);
  });

  it("does not let an obsolete roster refresh request the replacement account's roster", async () => {
    const pas = deferred<Awaited<ReturnType<typeof getPASToken>>>();
    jest.mocked(getPASToken).mockReturnValueOnce(pas.promise);
    const obsolete = refreshFriendsRoster(account("A")).catch(() => undefined);
    await connect(account("B"));
    pas.resolve("old-pas");
    await flush();
    try { expect(client().requestRoster).not.toHaveBeenCalled(); }
    finally { disconnectChatService(); await obsolete; }
  });

  it("does not publish a previous account's pending roster names into a new account", async () => {
    const names = deferred<Awaited<ReturnType<typeof getPlayerNames>>>();
    jest.mocked(getPlayerNames).mockReturnValueOnce(names.promise);
    await connect(account("A"));
    client().onRoster?.([{ jid: "only-A@fixture.invalid", name: "Unknown" }]);
    disconnectChatService();
    await connect(account("B"));
    names.resolve([{ Subject: "only-A", GameName: "A friend", TagLine: "A" }]);
    await flush();
    expect(useChatStore.getState().friends).toEqual({});
  });

  it("does not restore removed friends when an older roster lookup finishes last", async () => {
    const names = deferred<Awaited<ReturnType<typeof getPlayerNames>>>();
    jest.mocked(getPlayerNames).mockReturnValueOnce(names.promise);
    await connect();
    client().onRoster?.([{ jid: "removed@fixture.invalid", name: "Unknown" }]);
    client().onRoster?.([]);
    names.resolve([{ Subject: "removed", GameName: "Removed", TagLine: "OLD" }]);
    await flush();
    expect(useChatStore.getState().friends).toEqual({});
  });

  it("still resolves names when a second identical roster arrives during the lookup", async () => {
    const names = deferred<Awaited<ReturnType<typeof getPlayerNames>>>();
    jest.mocked(getPlayerNames).mockReturnValue(names.promise);
    await connect();
    const roster = [{ jid: "friend@fixture.invalid", name: "Unknown" }];
    client().onRoster?.(roster);
    client().onRoster?.(roster);
    names.resolve([{ Subject: "friend", GameName: "Resolved", TagLine: "TEST" }]);
    await flush();
    expect(useChatStore.getState().friends.friend.gameName).toBe("Resolved");
  });

  it("keeps the newest party when an old MUC token settles last", async () => {
    await connect();
    const oldToken = deferred<Awaited<ReturnType<typeof getPartyMucToken>>>();
    jest.mocked(getPartyMucToken).mockReturnValueOnce(oldToken.promise);
    const oldJoin = joinPartyXmppChat({ ...own, partyId: "old" });
    const obsolete = oldJoin.catch(() => undefined);
    await flush();
    await join("new");
    oldToken.resolve({ Room: "old-room", Token: "old-token" } as RoomReceipt);
    await obsolete;
    expect(useChatStore.getState().partyChatRoom).toBe("new-room");
    expect(client().joinRoom).toHaveBeenCalledTimes(1);
  });

  it("does not join an old account's room using the new account's client", async () => {
    await connect();
    const token = deferred<Awaited<ReturnType<typeof getPartyMucToken>>>();
    jest.mocked(getPartyMucToken).mockReturnValueOnce(token.promise);
    const obsolete = joinPartyXmppChat({ ...own, partyId: "old" }).catch(() => undefined);
    await flush();
    disconnectChatService();
    await connect(account("B"));
    token.resolve({ Room: "old-room", Token: "old-token" } as RoomReceipt);
    await obsolete;
    expect(client().joinRoom).not.toHaveBeenCalled();
    expect(useChatStore.getState().partyChatRoom).toBeNull();
  });

  it("invalidates the old room immediately while joining a new party", async () => {
    await connect();
    await join("old");
    const token = deferred<Awaited<ReturnType<typeof getPartyMucToken>>>();
    jest.mocked(getPartyMucToken).mockReturnValueOnce(token.promise);
    const joining = joinPartyXmppChat({ ...own, partyId: "new" });
    expect(() => sendPartyXmppMessage("private", { ...own, partyId: "old", roomName: "old-room" })).toThrow();
    expect(client().sendGroupMessage).not.toHaveBeenCalled();
    token.resolve({ Room: "new-room", Token: "new-token" } as RoomReceipt);
    await joining;
  });

  it("does not reuse a retired request when the user returns to the same party", async () => {
    await connect();
    const oldToken = deferred<Awaited<ReturnType<typeof getPartyMucToken>>>();
    const newToken = deferred<Awaited<ReturnType<typeof getPartyMucToken>>>();
    jest.mocked(getPartyMucToken).mockReturnValueOnce(oldToken.promise);
    const obsolete = joinPartyXmppChat({ ...own, partyId: "A" }).catch(() => undefined);
    await flush();
    await join("B");
    jest.mocked(getPartyMucToken).mockReturnValueOnce(newToken.promise);
    const returned = joinPartyXmppChat({ ...own, partyId: "A" });
    const outcome = returned.catch(() => "obsolete");
    await flush();
    expect(getPartyMucToken).toHaveBeenCalledTimes(3);
    newToken.resolve({ Room: "new-A-room", Token: "new-A-token" } as RoomReceipt);
    expect(await outcome).toBe("new-A-room");
    oldToken.resolve({ Room: "old-A-room", Token: "old-A-token" } as RoomReceipt);
    await obsolete;
    expect(useChatStore.getState().partyChatRoom).toBe("new-A-room");
  });
});

describe("party message echo reconciliation", () => {
  it("reconciles a server self echo by the outgoing stanza ID", async () => {
    await connect();
    const room = await join();
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "sent-1", timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "sent-1", timestamp: Date.now() });
    expect(useChatStore.getState().partyMessages[room]).toHaveLength(1);
  });

  it("preserves identical sends when their ID-bearing echoes arrive out of order", async () => {
    await connect();
    const room = await join();
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "sent-2", timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "sent-1", timestamp: Date.now() });
    const messages = useChatStore.getState().partyMessages[room];
    expect(messages).toHaveLength(2);
    expect(messages.every((message) => !message.pending)).toBe(true);
  });

  it("matches ID-less echoes one by one and preserves two legitimate identical sends", async () => {
    await connect();
    const room = await join();
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    client().onGroupMessage?.(room, own.userId, "hello", { timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { timestamp: Date.now() });
    expect(useChatStore.getState().partyMessages[room]).toHaveLength(2);
  });

  it("reconciles rewritten server IDs one by one and deduplicates their later delivery", async () => {
    await connect();
    const room = await join();
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "server-1", timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "server-2", timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "server-1", timestamp: Date.now() });
    expect(useChatStore.getState().partyMessages[room].map((message) => message.id)).toEqual(["server-1", "server-2"]);
  });

  it("keeps independent self messages after confirmation and delayed history separate", async () => {
    await connect();
    const room = await join();
    sendPartyXmppMessage("hello", { ...own, partyId: "party", roomName: room });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "sent-1", timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { id: "other-client-id", timestamp: Date.now() });
    client().onGroupMessage?.(room, own.userId, "hello", { timestamp: Date.now() - 60_000, isDelayed: true });
    expect(useChatStore.getState().partyMessages[room]).toHaveLength(3);
  });
});
