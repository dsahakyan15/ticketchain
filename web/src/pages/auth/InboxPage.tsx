import { useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
export default function InboxPage() {
  const { data: mail, error, loading } = useQuery(() => store.inbox());
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState<string>();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const unread = mail?.filter((m) => !m.read).length || 0;
  const messages = mail
    ?.filter((m) => !unreadOnly || !m.read)
    .sort((a, b) => b.createdAt - a.createdAt);
  return (
    <div className="panel-stack">
      <div className="title-row">
        <div>
          <h1>Նամակներ</h1>
          <p className="sub">{unread} չկարդացված նամակ</p>
        </div>
        <button
          className="btn"
          aria-pressed={unreadOnly}
          onClick={() => setUnreadOnly(!unreadOnly)}
        >
          {unreadOnly ? "Բոլոր նամակները" : "Միայն չկարդացվածները"}
        </button>
      </div>
      {(error || actionError) && (
        <p role="alert">{error?.message || actionError}</p>
      )}
      {loading ? (
        <p role="status">Բեռնվում է…</p>
      ) : (
        <section className="panel">
          <h2>Տոմսերի նամակներ</h2>
          {messages?.length === 0 && (
            <p className="empty">
              {unreadOnly
                ? "Չկարդացված նամակներ չկան։"
                : "Նամակներ դեռ չկան։ Տոմս գնելուց հետո այստեղ կստանաք Email հղումը։"}
            </p>
          )}
          <div className="rows">
            {messages?.map((m) => (
              <article className="row" key={m.id} style={{ flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 220px" }}>
                  <h3>{m.subject}</h3>
                  <p className="sub">
                    {new Date(m.createdAt).toLocaleString("hy-AM")} ·{" "}
                    {m.read ? "Կարդացված" : "Չկարդացված"}
                  </p>
                  {m.token && (
                    <Link
                      to={"/t/" + encodeURIComponent(m.token)}
                      onClick={() => {
                        void store
                          .markRead(m.id)
                          .catch((e: Error) => setActionError(e.message));
                      }}
                    >
                      Բացել Email հղումը
                    </Link>
                  )}
                </div>
                {!m.read && (
                  <button
                    className="btn"
                    disabled={busy === m.id}
                    onClick={async () => {
                      setBusy(m.id);
                      setActionError("");
                      try {
                        await store.markRead(m.id);
                      } catch (e) {
                        setActionError(
                          e instanceof Error
                            ? e.message
                            : "Գործողությունը չհաջողվեց",
                        );
                      } finally {
                        setBusy(undefined);
                      }
                    }}
                  >
                    Նշել կարդացված
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
