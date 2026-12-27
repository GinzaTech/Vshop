import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { TextInput } from "react-native";
import { PartyChatPanel } from "~/features/party/PartyChatPanel";
import { useChatStore } from "~/utils/chat-store";
import { joinPartyXmppChat, sendPartyXmppMessage } from "~/utils/chat-service";
import { getChatHistory, getPartyChatInfo } from "~/utils/riot-local-chat";

const mockUser = { accessToken: "access", entitlementsToken: "ent", region: "ap", id: "self" };
const mockTranslate = (key: string) => key;
jest.mock("~/hooks/useUserStore", () => ({ useUserStore: { getState: () => ({ user: mockUser }) } }));
jest.mock("~/utils/chat-service", () => ({ joinPartyXmppChat: jest.fn(), sendPartyXmppMessage: jest.fn(), watchOwnPartyPresence: jest.fn() }));
jest.mock("~/utils/riot-local-chat", () => ({ getPartyChatInfo: jest.fn(), getChatHistory: jest.fn(), sendPartyChatMessage: jest.fn() }));
jest.mock("~/hooks/useAppTranslation", () => ({ useTranslation: () => ({ t: mockTranslate }) }));
jest.mock("~/components/ui/AppIcon", () => "AppIcon");
jest.mock("~/components/ui/ContentCardTouchable", () => "ContentCardTouchable");

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((accept) => { resolve = accept; });
  return { promise, resolve };
};
const props = { accessToken: "access", entitlementsToken: "ent", region: "ap", currentUser: { id: "self", name: "Self", TagLine: "TEST" } };
let renderer: TestRenderer.ReactTestRenderer;
const flush = async () => { for (let count = 0; count < 8; count += 1) await Promise.resolve(); };
beforeEach(() => {
  useChatStore.getState().resetChatSession();
  useChatStore.getState().setStatus("authenticated");
  jest.mocked(getPartyChatInfo).mockResolvedValue(null);
  jest.mocked(getChatHistory).mockResolvedValue([]);
});
afterEach(() => { act(() => renderer?.unmount()); });

it("invalidates in-flight joins when the party changes or the panel unmounts", async () => {
  const pending = deferred<string>();
  jest.mocked(joinPartyXmppChat).mockReturnValue(pending.promise);
  await act(async () => { renderer = TestRenderer.create(<PartyChatPanel {...props} partyId="old" />); await flush(); });
  const old = jest.mocked(joinPartyXmppChat).mock.calls[0][0];
  expect(old.isCurrent?.()).toBe(true);
  await act(async () => { renderer.update(<PartyChatPanel {...props} partyId="new" />); await flush(); });
  expect(old.isCurrent?.()).toBe(false);
  const newest = jest.mocked(joinPartyXmppChat).mock.calls.at(-1)![0];
  expect(newest.isCurrent?.()).toBe(true);
  act(() => renderer.unmount());
  expect(newest.isCurrent?.()).toBe(false);
  await act(async () => { pending.resolve("ignored-room"); await flush(); });
});

it("does not let an obsolete local fallback replace the new party room", async () => {
  const local = deferred<Awaited<ReturnType<typeof getPartyChatInfo>>>();
  jest.mocked(getPartyChatInfo).mockReturnValueOnce(local.promise);
  jest.mocked(joinPartyXmppChat).mockRejectedValueOnce(new Error("join failed"));
  await act(async () => { renderer = TestRenderer.create(<PartyChatPanel {...props} partyId="old" />); await flush(); });
  jest.mocked(joinPartyXmppChat).mockImplementation(async () => { useChatStore.getState().setPartyChatRoom("new-room"); return "new-room"; });
  await act(async () => { renderer.update(<PartyChatPanel {...props} partyId="new" />); await flush(); });
  await act(async () => { local.resolve({ cid: "obsolete-local" }); await flush(); });
  expect(getChatHistory).not.toHaveBeenCalled();
  expect(useChatStore.getState().partyChatRoom).toBe("new-room");
});

it("sends with the account, party and room that the panel joined", async () => {
  jest.mocked(joinPartyXmppChat).mockImplementation(async () => { useChatStore.getState().setPartyChatRoom("bound-room"); return "bound-room"; });
  await act(async () => { renderer = TestRenderer.create(<PartyChatPanel {...props} partyId="party" />); await flush(); });
  act(() => renderer.root.findByType(TextInput).props.onChangeText("hello"));
  await act(async () => { await renderer.root.findByType(TextInput).props.onSubmitEditing(); });
  expect(sendPartyXmppMessage).toHaveBeenCalledWith("hello", { accessToken: "access", entitlementsToken: "ent", region: "ap", userId: "self", partyId: "party", roomName: "bound-room" });
});

it("releases the loading state when a pending join's owner changes to no party", async () => {
  const pending = deferred<string>();
  jest.mocked(joinPartyXmppChat).mockReturnValue(pending.promise);
  await act(async () => { renderer = TestRenderer.create(<PartyChatPanel {...props} partyId="old" />); await flush(); });
  const refresh = () => renderer.root.findByProps({ accessibilityLabel: "combat_page.chat.refresh" });
  expect(refresh().props.disabled).toBe(true);
  await act(async () => { renderer.update(<PartyChatPanel {...props} partyId={null} />); await flush(); });
  expect(refresh().props.disabled).toBe(false);
  await act(async () => { pending.resolve("old-room"); await flush(); });
  expect(refresh().props.disabled).toBe(false);
  expect(useChatStore.getState().partyChatRoom).toBeNull();
});
