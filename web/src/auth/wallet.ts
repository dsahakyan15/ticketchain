import type { User } from "@/store/types";
export interface SolanaWallet {
  name: string;
  address?: string;
}
export async function listSolanaWallets(): Promise<SolanaWallet[]> {
  return [{ name: "Դեմո դրամապանակ" }];
}
export async function connect(
  name: string,
): Promise<{ address: string; walletName: string }> {
  return {
    address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU3fQa",
    walletName: name,
  };
}
export async function signMessage(
  _address: string,
  text: string,
): Promise<string> {
  return "demo:" + btoa(unescape(encodeURIComponent(text)));
}
export async function confirmPayment(
  user: User,
  text: string,
): Promise<string> {
  return signMessage(user.wallets[0].address, text);
}
