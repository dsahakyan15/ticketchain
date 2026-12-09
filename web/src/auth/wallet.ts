import { getWallets } from "@wallet-standard/app";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import type { User } from "@/store/types";
export interface SolanaWallet {
  name: string;
  address?: string;
}
type ConnectFeature = {
  connect(): Promise<{ accounts: readonly WalletAccount[] }>;
};
type SignFeature = {
  signMessage(input: {
    account: WalletAccount;
    message: Uint8Array;
  }): Promise<readonly { signature: Uint8Array }[]>;
};
const compatible = (w: Wallet) =>
  w.chains.some((c) => c.startsWith("solana:")) &&
  !!w.features["standard:connect"];
const wallets = () => getWallets().get().filter(compatible);
const isSolana = (a: WalletAccount) =>
  a.chains.some((c) => c.startsWith("solana:"));
export async function listSolanaWallets(): Promise<SolanaWallet[]> {
  return wallets().map((w) => ({
    name: w.name,
    address: w.accounts.find(isSolana)?.address,
  }));
}
/** The two wallets offered on sign-in, each with its official download page. */
export const walletBrands = [
  { name: "MetaMask", install: "https://metamask.io/download/" },
  { name: "Phantom", install: "https://phantom.com/download" },
] as const;
export type WalletBrand = (typeof walletBrands)[number]["name"];
/** The registered Solana wallet of this brand, or undefined when its extension is absent. */
export function findBrandWallet(brand: WalletBrand): string | undefined {
  const key = brand.toLowerCase();
  return wallets().find((w) => w.name.toLowerCase().includes(key))?.name;
}
export function subscribeWallets(callback: () => void) {
  const registry = getWallets();
  const off = [
    registry.on("register", callback),
    registry.on("unregister", callback),
  ];
  return () => off.forEach((f) => f());
}
export async function connect(
  name: string,
): Promise<{ address: string; walletName: string }> {
  const wallet = wallets().find((w) => w.name === name);
  if (!wallet) throw new Error("Դրամապանակը հասանելի չէ։ Թարմացրեք էջը և կրկին փորձեք։");
  const result = await (
    wallet.features["standard:connect"] as ConnectFeature
  ).connect();
  const account = result.accounts.find(isSolana);
  if (!account) throw new Error("Ընտրեք Solana հաշիվ");
  return { address: account.address, walletName: wallet.name };
}
export async function disconnect(address?: string): Promise<void> {
  for (const wallet of wallets()) {
    if (address && !wallet.accounts.some((a) => a.address === address))
      continue;
    const feature = wallet.features["standard:disconnect"] as
      | { disconnect(): Promise<void> }
      | undefined;
    await feature?.disconnect();
  }
}
export async function signMessage(
  address: string,
  text: string,
  walletName?: string,
): Promise<string> {
  const available = wallets();
  const wallet =
    available.find((w) =>
      w.accounts.some((a) => a.address === address && isSolana(a)),
    ) || available.find((w) => w.name === walletName);
  if (!wallet)
    throw new Error("Միացրեք վճարման դրամապանակը պրոֆիլում և կրկին փորձեք");
  let account = wallet.accounts.find(
    (a) => a.address === address && isSolana(a),
  );
  if (!account) {
    const result = await (
      wallet.features["standard:connect"] as ConnectFeature
    ).connect();
    account = result.accounts.find((a) => a.address === address && isSolana(a));
    if (!account)
      throw new Error(
        "Դրամապանակում ընտրեք պրոֆիլին կապված Solana հաշիվը և կրկին փորձեք",
      );
  }
  const feature = wallet.features["solana:signMessage"] as
    | SignFeature
    | undefined;
  if (!account || !feature || !account.features.includes("solana:signMessage"))
    throw new Error(
      "Դրամապանակը չի աջակցում Solana հաղորդագրության ստորագրումը",
    );
  const [result] = await feature.signMessage({
    account,
    message: new TextEncoder().encode(text),
  });
  if (!result?.signature.length) throw new Error("Ստորագրությունը չի ստացվել");
  return btoa(String.fromCharCode(...result.signature));
}
export async function confirmPayment(
  user: User,
  text: string,
): Promise<string> {
  const wallet =
    user.wallets.find((w) => w.address === user.activeWallet) ||
    user.wallets.find((w) => !w.embedded) ||
    user.wallets[0];
  if (!wallet) throw new Error("Դրամապանակը բացակայում է");
  return user.demo || wallet.embedded
    ? "demo:" + btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    : signMessage(wallet.address, text, wallet.name);
}
