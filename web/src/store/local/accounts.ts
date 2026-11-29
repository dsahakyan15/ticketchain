import type { Profile, User } from "../types";
import {
  address as newAddress,
  check,
  find,
  id,
  journal,
  me,
  userView,
  activeWallet,
  type Context,
} from "./core";
export function accounts(c: Context) {
  const login = (u: User) => {
    check(!u.service, "SERVICE_ACCOUNT", "Ծառայողական հաշիվ մուտքն արգելված է");
    c.s.sessionId = u.id;
    if (
      c.adminEmails.includes(u.email.toLowerCase()) &&
      !u.roles.includes("admin")
    )
      u.roles.push("admin");
    return userView(c, u);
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
        ...userView(c, u),
        ticketCount: c.s.tickets.filter(
          (t) => t.ownerId === u.id && !t.refunded,
        ).length,
        pendingPayouts: [...totals].map(([eventId, usdc]) => ({
          eventId,
          eventTitle: find(c.s.events, eventId).title,
          usdc,
        })),
      };
    },
    signInWithGoogle: (p: Profile) => {
      p = validateProfile(p);
      return login(
        c.s.users.find(
          (u) => u.email.toLowerCase() === p.email.toLowerCase(),
        ) || newUser(p),
      );
    },
    signInWithWallet: (address: string, name: string) => {
      check(address.length >= 32, "WALLET");
      const u =
        c.s.users.find((u) => u.wallets.some((w) => w.address === address)) ||
        newUser({ email: "", name: "" }, address, name);
      u.activeWallet = address;
      return login(u);
    },
    linkWallet: (address: string, name: string) => {
      const u = me(c);
      check(address.length >= 32, "WALLET");
      check(
        !c.s.users.some((x) => x.wallets.some((w) => w.address === address)),
        "WALLET_LINKED",
      );
      u.wallets.push({ address, name, embedded: false });
      u.activeWallet = address;
      return userView(c, u);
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
      check(
        u.wallets.some((w) => w.address === address),
        "WALLET",
        "Դրամապանակը չի գտնվել",
      );
      u.wallets = u.wallets.filter((w) => w.address !== address);
      u.activeWallet = activeWallet(u).address;
      return userView(c, u);
    },
    setActiveWallet: (address: string) => {
      const u = me(c);
      check(
        u.wallets.some((w) => w.address === address),
        "WALLET",
        "Դրամապանակը չի գտնվել",
      );
      u.activeWallet = address;
      return userView(c, u);
    },
    completeProfile: (profile: Profile) => {
      const u = me(c),
        p = validateProfile(profile);
      check(
        !c.s.users.some(
          (x) => x.id !== u.id && x.email.toLowerCase() === p.email,
        ),
        "EMAIL_IN_USE",
        "Այս էլ․ հասցեն արդեն օգտագործվում է այլ հաշվում",
      );
      Object.assign(u, p);
      return login(u);
    },
    signOut: () => {
      c.s.sessionId = null;
    },
    listDemoAccounts: () =>
      c.s.users.filter((u) => u.demo && !u.service).map((u) => userView(c, u)),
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
      return userView(c, u);
    },
  };
}

function validateProfile(p: Profile): Profile {
  const name = p.name.trim(),
    email = p.email.trim().toLowerCase();
  check(
    name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    "PROFILE",
    "Մուտքագրեք անունը և վավեր էլ․ հասցե",
  );
  return { name, email };
}
