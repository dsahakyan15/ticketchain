import { useState } from "react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Role, User } from "@/store/types";
import { AdminNav, QueryState, message, roleNames } from "./shared";

function UserRow({ user: u }: { user: User }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function toggle(role: Role, enabled: boolean) {
    setBusy(true);
    setError("");
    try {
      await store.setRole(u.id, role, enabled);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <tr>
      <td>
        <b>{u.name}</b>
        <span className="sub">{u.email || "Էլ․ փոստ չկա"}</span>
        <span className="sub mono-id">{u.id}</span>
      </td>
      <td>{u.wallets.some((w) => w.embedded) ? "Google" : "Դրամապանակ"}</td>
      <td>
        {u.wallets.map((w) => (
          <div key={w.address}>
            <span>{w.embedded ? "Ներդրված դրամապանակ" : w.name}</span>
            <details>
              <summary className="mono-id">
                {w.address.slice(0, 4)}…{w.address.slice(-4)}
              </summary>
              <span className="mono-id" style={{ overflowWrap: "anywhere" }}>
                {w.address}
              </span>
            </details>
          </div>
        ))}
      </td>
      <td>
        <span className="pill">Մասնակից</span>
        <div className="panel-stack" style={{ gap: 8, marginTop: 8 }}>
          {(["organizer", "controller", "admin"] as const).map((role) => (
            <label
              key={role}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <input
                type="checkbox"
                checked={u.roles.includes(role)}
                disabled={busy}
                onChange={(e) => void toggle(role, e.target.checked)}
                aria-label={`${u.name} · ${roleNames[role]}`}
              />
              {roleNames[role]}
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
      </td>
      <td className="n">{u.ticketCount ?? "—"}</td>
    </tr>
  );
}
export default function UsersPage() {
  const query = useQuery(() => store.listUsers());
  const [search, setSearch] = useState("");
  const q = search.trim().toLocaleLowerCase();
  const users =
    query.data?.filter((u) =>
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
    ) || [];
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Մասնակիցներ</h1>
          <p className="sub">Հաշիվներ, դրամապանակներ և դերեր</p>
        </div>
      </div>
      <AdminNav />
      <section className="panel">
        <header style={{ flexWrap: "wrap" }}>
          <h2>{users.length} մասնակից</h2>
          <label className="field">
            Որոնում
            <input
              className="input"
              type="search"
              placeholder="Անուն, էլ․ փոստ կամ դրամապանակ"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </header>
        <QueryState {...query} retry={query.refresh} />
        <div className="table-wrap tc-admin-table">
          <table>
            <thead>
              <tr>
                <th>Մասնակից</th>
                <th>Մուտքի եղանակ</th>
                <th>Դրամապանակներ</th>
                <th>Դերեր</th>
                <th className="n">Տոմսեր</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <UserRow key={u.id} user={u} />
              ))}
            </tbody>
          </table>
        </div>
        {!query.loading && !query.error && !users.length && (
          <p className="empty">Մասնակիցներ չեն գտնվել։</p>
        )}
      </section>
    </>
  );
}
