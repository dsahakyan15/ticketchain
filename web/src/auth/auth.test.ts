import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodeGoogleCredential } from "./google";
import {
  confirmPayment,
  connect,
  disconnect,
  listSolanaWallets,
  signMessage,
} from "./wallet";
import type { User } from "@/store/types";

const registry = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@wallet-standard/app", () => ({ getWallets: () => registry }));
const account = {
  address: "SolanaAddress",
  chains: ["solana:mainnet"],
  features: ["solana:signMessage"],
};
const signer = vi.fn(async () => [{ signature: new Uint8Array([1, 2, 3]) }]);
const disconnectWallet = vi.fn(async () => {});
const provider = {
  name: "Phantom",
  chains: ["solana:mainnet"],
  accounts: [account],
  features: {
    "standard:connect": {
      connect: vi.fn(async () => ({ accounts: [account] })),
    },
    "standard:disconnect": { disconnect: disconnectWallet },
    "solana:signMessage": { signMessage: signer },
  },
};
beforeEach(() => {
  vi.clearAllMocks();
  registry.get.mockReturnValue([provider]);
});
describe("auth adapters", () => {
  it("decodes UTF-8 Google identity claims and rejects incomplete credentials", () => {
    const claims = {
      email: "test@example.com",
      name: "Արամ",
      picture: "https://example.com/photo",
    };
    const payload = btoa(
      String.fromCharCode(...new TextEncoder().encode(JSON.stringify(claims))),
    )
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    expect(decodeGoogleCredential("header." + payload + ".signature")).toEqual(
      claims,
    );
    expect(() => decodeGoogleCredential("invalid")).toThrow();
    expect(() => decodeGoogleCredential("header.e30.signature")).toThrow();
  });
  it("discovers only Solana wallets with standard connect", async () => {
    registry.get.mockReturnValue([
      provider,
      { ...provider, name: "Ethereum", chains: ["eip155:1"] },
      { ...provider, features: {} },
    ]);
    expect(await listSolanaWallets()).toEqual([
      { name: "Phantom", address: account.address },
    ]);
    expect(await connect("Phantom")).toEqual({
      address: account.address,
      walletName: "Phantom",
    });
    await expect(connect("Missing")).rejects.toThrow();
  });
  it("signs the exact message with the requested Solana account and disconnects", async () => {
    expect(
      await signMessage(account.address, "Վճարում hold-123: 50 USDC"),
    ).toBe("AQID");
    expect(signer).toHaveBeenCalledWith({
      account,
      message: new TextEncoder().encode("Վճարում hold-123: 50 USDC"),
    });
    await expect(signMessage("DifferentAddress", "pay")).rejects.toThrow();
    await disconnect(account.address);
    expect(disconnectWallet).toHaveBeenCalledOnce();
  });
  it("never replaces unavailable external signing with a mock signature", async () => {
    registry.get.mockReturnValue([]);
    const user = {
      wallets: [{ address: account.address, name: "Phantom", embedded: false }],
    } as User;
    await expect(confirmPayment(user, "pay")).rejects.toThrow();
    user.demo = true;
    expect(await confirmPayment(user, "pay")).toMatch(/^demo:/);
    user.demo = false;
    user.wallets[0].embedded = true;
    expect(await confirmPayment(user, "pay")).toMatch(/^demo:/);
  });
  it("requests a real signature from a connected linked external wallet", async () => {
    const user = {
      wallets: [
        { address: "embedded", name: "Embedded", embedded: true },
        { address: account.address, name: "Phantom", embedded: false },
      ],
    } as User;
    expect(await confirmPayment(user, "pay")).toBe("AQID");
    expect(signer).toHaveBeenCalledOnce();
  });
  it("reconnects a saved external wallet before requesting its signature", async () => {
    registry.get.mockReturnValue([{ ...provider, accounts: [] }]);
    const user = {
      wallets: [{ address: account.address, name: "Phantom", embedded: false }],
      activeWallet: account.address,
    } as User;
    expect(await confirmPayment(user, "pay after reload")).toBe("AQID");
    expect(
      provider.features["standard:connect"].connect,
    ).toHaveBeenCalledOnce();
    expect(signer).toHaveBeenCalledWith({
      account,
      message: new TextEncoder().encode("pay after reload"),
    });
  });
  it("does not sign with a different account returned by reconnection", async () => {
    registry.get.mockReturnValue([{ ...provider, accounts: [] }]);
    provider.features["standard:connect"].connect.mockResolvedValueOnce({
      accounts: [{ ...account, address: "OtherSolanaAddress" }],
    });
    const user = {
      wallets: [{ address: account.address, name: "Phantom", embedded: false }],
    } as User;
    await expect(confirmPayment(user, "pay")).rejects.toThrow();
    expect(
      provider.features["standard:connect"].connect,
    ).toHaveBeenCalledOnce();
    expect(signer).not.toHaveBeenCalled();
  });
});

it("honors the active wallet before external fallback and never silently switches", async () => {
  const user = {
    wallets: [
      { address: "embedded", name: "Embedded", embedded: true },
      { address: account.address, name: "Phantom", embedded: false },
    ],
    activeWallet: "embedded",
  } as User;
  expect(await confirmPayment(user, "pay")).toMatch(/^demo:/);
  expect(signer).not.toHaveBeenCalled();
  user.activeWallet = account.address;
  expect(await confirmPayment(user, "pay")).toBe("AQID");
  registry.get.mockReturnValue([]);
  await expect(confirmPayment(user, "pay")).rejects.toThrow();
  user.activeWallet = undefined;
  await expect(confirmPayment(user, "pay")).rejects.toThrow();
});
