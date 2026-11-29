import type { Profile, User } from "../types";
import {
  address as newAddress,
  check,
  find,
  id,
  journal,
  me,
  type Context,
} from "./core";
export function accounts(c: Context) {
  const login = (u: User) => {
    c.s.sessionId = u.id;
    if (
      c.adminEmails.includes(u.email.toLowerCase()) &&
      !u.roles.includes("admin")
    )
      u.roles.push("admin");
    return u;
  };
  const newUser = (p: Profile, address?: string, name?: string): User => {
    const u: User = {
      id: id(),
      ...p,
      roles: ["participant"],
      wallets: [
        {
          address: address || newAddress(),
          name: name || "Ներդրված դրամապանակ",
          embedded: !address,
        },
      ],
      balance: 0,
      pendingPayout: 0,
    };
    c.s.users.push(u);
    return login(u);
  };
  return {
    getSession: () => {
      const u = c.s.users.find((u) => u.id === c.s.sessionId);
      if (!u) return null;
      const totals = new Map<string, number>();
      for (const p of c.s.payouts.filter(
        (p) => p.userId === u.id && p.status === "held",
      ))
        totals.set(p.eventId, (totals.get(p.eventId) || 0) + p.amount / 390);
      return {
        ...u,
        pendingPayouts: [...totals].map(([eventId, usdc]) => ({
          eventId,
          eventTitle: find(c.s.events, eventId).title,
          usdc,
        })),
      };
    },
    signInWithGoogle: (p: Profile) => {
      check(p.email.includes("@") && p.name.trim(), "PROFILE");
      return login(
        c.s.users.find(
          (u) => u.email.toLowerCase() === p.email.toLowerCase(),
        ) || newUser(p),
      );
    },
    signInWithWallet: (address: string, name: string) => {
      check(address.length >= 32, "WALLET");
      return login(
        c.s.users.find((u) => u.wallets.some((w) => w.address === address)) ||
          newUser({ email: "", name: address.slice(0, 8) }, address, name),
      );
    },
    linkWallet: (address: string, name: string) => {
      const u = me(c);
      check(address.length >= 32, "WALLET");
      check(
        !c.s.users.some((x) => x.wallets.some((w) => w.address === address)),
        "WALLET_LINKED",
      );
      u.wallets.push({ address, name, embedded: false });
      return u;
    },
    unlinkWallet: (address: string) => {
      const u = me(c);
      check(u.wallets.length > 1, "LAST_WALLET");
      check(
        !c.s.tickets.some(
          (t) =>
            t.ownerId === u.id && t.ownerAddress === address && !t.refunded,
        ),
        "WALLET_IN_USE",
      );
      u.wallets = u.wallets.filter((w) => w.address !== address);
      return u;
    },
    signOut: () => {
      c.s.sessionId = null;
    },
    listDemoAccounts: () => c.s.users.filter((u) => u.demo),
    signInAsDemo: (key: string) => {
      const u = find(c.s.users, key);
      check(u.demo, "NOT_DEMO");
      return login(u);
    },
    topUp: (usdc: number) => {
      check(Number.isFinite(usdc) && usdc > 0, "AMOUNT");
      const u = me(c);
      u.balance += usdc;
      journal(c, "TopUp", u.id, usdc * 390);
      return u;
    },
  };
}
