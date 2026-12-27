import { NativeModules } from "react-native";
import TcpSocket from "react-native-tcp-socket";
import { XMPPClient } from "~/utils/xmpp-client";

jest.mock("react-native-tcp-socket", () => ({ __esModule: true, default: { connectTLS: jest.fn() } }));

let client: XMPPClient;
let receive: (data: { toString: () => string }) => void;
let write: jest.Mock;
beforeEach(() => {
  Object.defineProperty(NativeModules, "TcpSockets", { configurable: true, value: {} });
  write = jest.fn();
  const socket = { destroyed: false, write, destroy: jest.fn(), on: jest.fn((event: string, callback: typeof receive) => {
    if (event === "data") receive = callback;
  }) };
  jest.mocked(TcpSocket.connectTLS).mockReturnValue(socket as unknown as ReturnType<typeof TcpSocket.connectTLS>);
  client = new XMPPClient({ rsoToken: "fixture-rso", pasToken: "fixture-pas", entitlementsToken: "fixture-ent", host: "jp1.chat.si.riotgames.com", xmppRegion: "jp1" });
  client.connect();
  receive({ toString: () => '<iq id="_xmpp_session1" type="result"/>' });
});
afterEach(() => { client.disconnect(); jest.restoreAllMocks(); });

it("writes a unique stanza ID for each legitimate group send and returns that ID", () => {
  jest.spyOn(Date, "now").mockReturnValue(1_800_000_000_000);
  const first = client.sendGroupMessage("party@fixture.invalid", "same");
  const second = client.sendGroupMessage("party@fixture.invalid", "same");
  if (!first || !second) throw new Error("Fixture socket should accept writes");
  expect(first.id).not.toBe(second.id);
  expect(write).toHaveBeenCalledWith(expect.stringContaining(`id="${first.id}"`), "utf8", expect.any(Function));
  expect(write).toHaveBeenCalledWith(expect.stringContaining(`id="${second.id}"`), "utf8", expect.any(Function));
});

it("delivers echo IDs and delayed timestamps to the service without inventing an ID", () => {
  client.onGroupMessage = jest.fn();
  receive({ toString: () => '<message from="party@fixture.invalid/self" type="groupchat" id="sent-id"><body>hi</body></message>' });
  expect(client.onGroupMessage).toHaveBeenLastCalledWith("party@fixture.invalid", "self", "hi", { id: "sent-id", timestamp: expect.any(Number), isDelayed: false });
  receive({ toString: () => '<message from="party@fixture.invalid/self" type="groupchat"><body>old</body><delay stamp="2026-01-01T00:00:00Z"/></message>' });
  expect(client.onGroupMessage).toHaveBeenLastCalledWith("party@fixture.invalid", "self", "old", { id: undefined, timestamp: Date.parse("2026-01-01T00:00:00Z"), isDelayed: true });
});
