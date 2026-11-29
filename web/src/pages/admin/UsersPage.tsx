import { useState } from "react";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import type { Role, User } from "@/store/types";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  PageHeader,
  useToast,
} from "@/components/ui";
import { AdminNav, QueryState, message, roleNames } from "./shared";
const editable = ["organizer", "controller", "admin"] as const;
const consequences: Record<string, string> = {
  controller:
    "Հսկիչը կհեռացվի բոլոր միջոցառումներից և կկորցնի սկաների հասանելիությունը։",
  organizer:
    "Չավարտված միջոցառումները կթաքցվեն կատալոգից, իսկ ակտիվ ամրագրումները կազատվեն։",
  admin:
    "Օգտատերը կկորցնի եկամուտների, KYC հայտերի և դերերի կառավարման հասանելիությունը։",
};
function UserRow({
  user: u,
  self,
  adminCount,
}: {
  user: User;
  self: boolean;
  adminCount: number;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [revoke, setRevoke] = useState<Role>();
  const toast = useToast();
  const env = (import.meta.env.VITE_ADMIN_EMAILS || "")
    .split(",")
    .map((s: string) => s.trim().toLowerCase())
    .includes(u.email.toLowerCase());
  function reason(role: Role) {
    if (u.service) return "Ծառայողական հաշվի դերերը չեն խմբագրվում։";
    if (role === "admin" && u.roles.includes(role)) {
      if (env) return "Դերը սահմանված է համակարգի կարգավորումներով։";
      if (adminCount <= 1) return "Վերջին ադմինիստրատորի դերը չի հեռացվում։";
      if (self) return "Ձեր ադմինիստրատորի դերը չի հեռացվում։";
    }
    if (u.lockedRoles?.includes(role))
      return role === "organizer"
        ? "Կան չավարտված միջոցառումներ՝ վաճառված տոմսերով։"
        : "Այս դերը պաշտպանված է համակարգով։";
    return "";
  }
  async function toggle(role: Role, enabled: boolean) {
    setBusy(true);
    setError("");
    try {
      await store.setRole(u.id, role, enabled);
      setRevoke(undefined);
      toast({
        message:
          u.name +
          " · " +
          roleNames[role] +
          "՝ " +
          (enabled ? "ավելացված է" : "հեռացված է"),
        tone: "positive",
      });
    } catch (e) {
      setError(message(e));
      throw e;
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="r08-user">
      <div className="r08-identity">
        <h2>
          {u.name} {self && <Badge>Դուք</Badge>}
        </h2>
        <p>{u.email || "Էլ․ փոստ չկա"}</p>
        <small>
          {u.wallets.some((w) => w.embedded) ? "Google" : "Դրամապանակ"} ·{" "}
          {u.ticketCount ?? 0} տոմս
        </small>
        {u.wallets.map((w) => (
          <details key={w.address}>
            <summary>
              {w.name} · {w.address.slice(0, 4)}…{w.address.slice(-4)}
            </summary>
            <p className="r08-wrap">{w.address}</p>
          </details>
        ))}
      </div>
      <div className="r08-roles">
        <p className="r08-muted">Մասնակից · պարտադիր դեր</p>
        {editable.map((role) => {
          const locked = reason(role);
          return (
            <div key={role}>
              <Button
                className="r08-role"
                variant="ghost"
                role="switch"
                aria-checked={u.roles.includes(role)}
                aria-label={u.name + " · " + roleNames[role]}
                aria-describedby={
                  locked ? u.id + "-" + role + "-lock" : undefined
                }
                disabled={busy || !!locked}
                onClick={() =>
                  u.roles.includes(role)
                    ? setRevoke(role)
                    : void toggle(role, true).catch(() => {})
                }
              >
                <span>{roleNames[role]}</span>
                <span aria-hidden="true">
                  {u.roles.includes(role) ? "Միացված" : "Ավելացնել"}
                </span>
              </Button>
              {locked && (
                <small id={u.id + "-" + role + "-lock"}>{locked}</small>
              )}
            </div>
          );
        })}
        {error && !revoke && (
          <p role="alert" className="r08-error">
            {error}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={!!revoke}
        onClose={() => setRevoke(undefined)}
        title={"Հեռացնե՞լ " + (revoke ? roleNames[revoke] : "") + " դերը"}
        consequences={u.name + " · " + (revoke ? consequences[revoke] : "")}
        confirmLabel="Հեռացնել դերը"
        danger
        onConfirm={() => (revoke ? toggle(revoke, false) : undefined)}
      />
    </article>
  );
}
export default function UsersPage() {
  const query = useQuery(() => store.listUsers());
  const { data: session } = useSession();
  const [search, setSearch] = useState("");
  const q = search.trim().toLocaleLowerCase();
  const users = (query.data || []).filter((u) =>
    [
      u.name,
      u.email,
      u.id,
      ...u.wallets.map((w) => w.address),
      ...u.roles.map((r) => roleNames[r]),
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(q),
  );
  return (
    <div className="r08">
      <PageHeader
        title="Օգտատերեր"
        description="Հաշիվներ և հասանելիության իրավունքներ"
      />
      <AdminNav />
      <div className="r08-toolbar">
        <Field label="Որոնել օգտատեր">
          <Input
            type="search"
            placeholder="Անուն, էլ․ փոստ կամ դրամապանակ"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
        {query.data && <span>{users.length} օգտատեր</span>}
      </div>
      <QueryState {...query} retry={query.refresh} />
      {!query.error && !query.loading && (
        <>
          <div className="r08-user-head">
            <span>Օգտատեր / դրամապանակներ</span>
            <span>Դերեր</span>
          </div>
          {users.map((u) => (
            <UserRow
              key={u.id}
              user={u}
              self={session?.id === u.id}
              adminCount={
                query.data?.filter((x) => x.roles.includes("admin")).length || 0
              }
            />
          ))}
          {!users.length && (
            <EmptyState
              title="Օգտատերեր չեն գտնվել։"
              action={
                search ? (
                  <Button onClick={() => setSearch("")}>Մաքրել որոնումը</Button>
                ) : undefined
              }
            />
          )}
        </>
      )}
    </div>
  );
}
