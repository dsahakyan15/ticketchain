import type { KycForm, Range, Role, TxFilter } from "../types";
import {
  check,
  find,
  id,
  me,
  nonemptyText,
  recordInput,
  requireProfile,
  userView,
  organizerHasSales,
  type Context,
} from "./core";
export function admin(c: Context) {
  return {
    submitKyc: (form: KycForm) => {
      const u = requireProfile(c);
      check(
        recordInput(form) && nonemptyText(form.organization, 180) &&
          typeof form.taxId === "string" && /^\d{8}$/.test(form.taxId) &&
          (form.contact === undefined || (typeof form.contact === "string" && form.contact.length <= 254)) &&
          (form.description === undefined || (typeof form.description === "string" && form.description.length <= 6000)) &&
          (form.documents === undefined || (Array.isArray(form.documents) && form.documents.length <= 10 &&
            form.documents.every((document) => nonemptyText(document, 2048)))),
        "KYC_INPUT",
      );
      check(
        !c.s.kyc.some((k) => k.userId === u.id && k.status === "pending"),
        "KYC_PENDING",
      );
      const k = {
        organization: form.organization,
        taxId: form.taxId,
        contact: form.contact,
        description: form.description,
        documents: form.documents?.slice(),
        id: id(),
        userId: u.id,
        status: "pending" as const,
        createdAt: c.now(),
      };
      c.s.kyc.push(k);
      return k;
    },
    listKycApplications: () => {
      const u = me(c);
      return u.roles.includes("admin")
        ? c.s.kyc
        : c.s.kyc.filter((k) => k.userId === u.id);
    },
    reviewKyc: (key: string, approve: boolean, note?: string) => {
      me(c, "admin");
      const k = find(c.s.kyc, key);
      check(k.status === "pending", "KYC_REVIEWED");
      check(
        typeof approve === "boolean" && (note === undefined || nonemptyText(note, 3000)) &&
          (approve || note),
        "KYC_REASON", "Նշեք մերժման պատճառը",
      );
      k.status = approve ? "approved" : "rejected";
      k.note = note;
      const u = find(c.s.users, k.userId);
      if (approve && !u.roles.includes("organizer")) u.roles.push("organizer");
      c.s.mails.push({
        id: id(),
        userId: u.id,
        ticketId: "",
        token: "",
        read: false,
        subject: approve
          ? "Ձեր KYC հայտը հաստատվել է․ Կազմակերպիչ բաժինը հասանելի է"
          : `Ձեր KYC հայտը մերժվել է․ ${note!.trim()}`,
        createdAt: c.now(),
      });
      return k;
    },
    listUsers: () => {
      me(c, "admin");
      return c.s.users.map((u) => ({
        ...userView(c, u),
        ticketCount: c.s.tickets.filter(
          (t) => t.ownerId === u.id && !t.refunded,
        ).length,
      }));
    },
    setRole: (key: string, role: Role, enabled: boolean) => {
      const actor = me(c, "admin");
      check(
        ["participant", "organizer", "controller", "admin"].includes(role) &&
          typeof enabled === "boolean",
        "ROLE",
      );
      const u = find(c.s.users, key);
      check(
        role !== "participant" || enabled,
        "PARTICIPANT_REQUIRED",
        "Մասնակից դերը հեռացնել հնարավոր չէ",
      );
      if (!enabled && u.roles.includes(role)) {
        if (role === "admin") {
          check(
            actor.id !== u.id,
            "SELF_DEMOTION",
            "Չեք կարող հեռացնել ձեր սեփական ադմինիստրատորի դերը",
          );

          check(
            !c.adminEmails.includes(u.email.toLowerCase()),
            "ENV_ADMIN",
            "Այս ադմինիստրատորի դերը սահմանված է համակարգով",
          );
          check(
            c.s.users.filter((x) => x.roles.includes("admin")).length > 1,
            "LAST_ADMIN",
            "Վերջին ադմինիստրատորի դերը հեռացնել հնարավոր չէ",
          );
        }
        if (role === "organizer") {
          check(
            !organizerHasSales(c, u.id),
            "ORGANIZER_HAS_SALES",
            "Կան չավարտված միջոցառումներ՝ վաճառված տոմսերով",
          );
          c.s.events
            .filter(
              (e) =>
                e.organizerId === u.id && e.endsAt > c.now() && !e.cancelled,
            )
            .forEach((e) => {
              e.hidden = true;
              c.s.holds
                .filter((h) => h.eventId === e.id && h.status === "Active")
                .forEach((h) => (h.status = "Released"));
            });
        }
        if (role === "controller")
          c.s.events.forEach(
            (e) =>
              (e.controllerIds = e.controllerIds.filter((x) => x !== u.id)),
          );
      }
      u.roles = u.roles.filter((r) => r !== role);
      if (enabled) u.roles.push(role);
      return userView(c, u);
    },
    txLog: (f: TxFilter = {}) => {
      const u = me(c);
      const isAdmin = u.roles.includes("admin");
      const ownOnly = f.userId === u.id;
      check(isAdmin || ownOnly || u.roles.includes("organizer"), "FORBIDDEN");
      const eventIds = c.s.events
        .filter((e) => e.organizerId === u.id)
        .map((e) => e.id);
      return c.s.txs.filter(
        (t) =>
          (isAdmin ||
            (ownOnly && t.userId === u.id) ||
            (!!t.eventId && eventIds.includes(t.eventId))) &&
          (!f.status || t.status === f.status) &&
          (!f.eventId || t.eventId === f.eventId) &&
          (!f.userId || t.userId === f.userId) &&
          (f.from === undefined || t.createdAt >= f.from) &&
          (f.to === undefined || t.createdAt <= f.to),
      ).map((transaction) => {
        if (isAdmin || transaction.userId === u.id) return transaction;
        const { options, holdId, walletAddress, ...organizerView } = transaction;
        return organizerView;
      });
    },
    platformRevenue: (range: Range = {}) => {
      me(c, "admin");
      const transactions = c.s.txs.filter(
        (t) =>
          t.status === "Success" &&
          (t.kind === "Mint" || t.kind === "Resale") &&
          (range.from === undefined || t.createdAt >= range.from) &&
          (range.to === undefined || t.createdAt <= range.to) &&
          !c.s.events.find((e) => e.id === t.eventId)?.cancelled,
      );
      const primary = transactions
          .filter((t) => t.kind === "Mint")
          .reduce((n, t) => n + (t.quote?.platform || 0), 0),
        resale = transactions
          .filter((t) => t.kind === "Resale")
          .reduce((n, t) => n + (t.quote?.platform || 0), 0),
        fees = transactions.reduce((n, t) => n + (t.quote?.fee || 0), 0);
      return {
        primary,
        resale,
        fees,
        total: primary + resale + fees,
        transactions,
      };
    },
  };
}
