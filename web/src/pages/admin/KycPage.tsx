import { useState } from "react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { KycApplication, User } from "@/store/types";
import { AdminNav, QueryState, dateTime, message } from "./shared";

function Application({
  application: k,
  user,
}: {
  application: KycApplication;
  user?: User;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function review(approve: boolean) {
    setBusy(true);
    setError("");
    try {
      await store.reviewKyc(k.id, approve, note.trim() || undefined);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <header style={{ flexWrap: "wrap" }}>
        <h2>{k.organization}</h2>
        <span
          className={
            "pill " +
            (k.status === "approved"
              ? "pos"
              : k.status === "rejected"
                ? "neg"
                : "warn")
          }
        >
          {k.status === "pending"
            ? "Սպասում է"
            : k.status === "approved"
              ? "Հաստատված"
              : "Մերժված"}
        </span>
      </header>
      <p>
        {user?.name || k.userId} · {user?.email || "Էլ․ փոստ չկա"}
      </p>
      <p className="sub">
        ՀՎՀՀ {k.taxId} · {dateTime(k.createdAt)}
      </p>
      <details>
        <summary>
          Հայտի տվյալները · {k.documents?.length || 0} փաստաթուղթ
        </summary>
        <p className="mono-id">{k.id}</p>
        {k.documents?.length ? (
          <ul>
            {k.documents.map((document, i) => (
              <li key={i} style={{ overflowWrap: "anywhere" }}>
                {document}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Փաստաթղթեր չեն ներկայացվել։</p>
        )}
      </details>
      {k.note && <p>Պատճառ՝ {k.note}</p>}
      {k.status === "pending" && (
        <form
          className="panel-stack"
          style={{ marginTop: 16 }}
          onSubmit={(e) => {
            e.preventDefault();
            void review(false);
          }}
        >
          <label className="field">
            Մերժման պատճառ
            <input
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              required
              disabled={busy}
            />
          </label>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() => void review(true)}
            >
              {busy ? "Պահպանվում է…" : "Հաստատել"}
            </button>
            <button className="btn" disabled={busy || !note.trim()}>
              Մերժել
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
export default function KycPage() {
  const query = useQuery(async () => {
    const [applications, users] = await Promise.all([
      store.listKycApplications(),
      store.listUsers(),
    ]);
    return { applications, users };
  });
  const [status, setStatus] = useState("pending");
  const applications = (query.data?.applications || [])
    .filter((k) => !status || k.status === status)
    .sort((a, b) => a.createdAt - b.createdAt);
  return (
    <>
      <div className="title-row">
        <div>
          <h1>KYC հայտեր</h1>
          <p className="sub">
            {query.data?.applications.filter((k) => k.status === "pending")
              .length ?? "—"}{" "}
            հայտ սպասում է հաստատման
          </p>
        </div>
      </div>
      <AdminNav />
      <div className="title-row">
        <label className="field">
          Հայտի կարգավիճակ
          <select
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="pending">Սպասում է</option>
            <option value="approved">Հաստատված</option>
            <option value="rejected">Մերժված</option>
            <option value="">Բոլորը</option>
          </select>
        </label>
      </div>
      <QueryState {...query} retry={query.refresh} />
      <div className="panel-stack">
        {applications.map((k) => (
          <Application
            key={k.id}
            application={k}
            user={query.data?.users.find((u) => u.id === k.userId)}
          />
        ))}
        {!query.loading && !query.error && !applications.length && (
          <p className="empty">Այս կարգավիճակով KYC հայտեր չկան։</p>
        )}
      </div>
    </>
  );
}
