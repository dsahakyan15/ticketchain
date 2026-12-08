import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { dateTime } from "@/shared/lib/yerevanDate";
import { useQuery } from "@/store/react";
import {
  Button,
  EmptyState,
  List,
  ListRow,
  PageHeader,
  SegmentedControl,
  Skeleton,
  StatusPill,
  StickyActionBar,
  useToast,
} from "@/components/ui";
import type { Mail } from "@/store/types";
import "./auth.css";
import TransferHistory from "../tickets/TransferHistory";
export default function InboxPage() {
  const { data: mail, error, loading, refresh } = useQuery(() => store.inbox()),
    [filter, setFilter] = useState<"all" | "unread">("all"),
    [busy, setBusy] = useState<string>(),
    [actionError, setActionError] = useState<{ id: string; message: string }>();
  const toast = useToast(),
    navigate = useNavigate(),
    unread = mail?.filter((m) => !m.read).length || 0;
  const messages = mail
    ?.filter((m) => filter === "all" || !m.read)
    .sort((a, b) => b.createdAt - a.createdAt);
  const read = async (m: Mail, open = false) => {
    setBusy(m.id);
    setActionError(undefined);
    try {
      if (!m.read) {
        await store.markRead(m.id);
        toast({ message: "Նամակը նշված է կարդացված։", tone: "positive" });
      }
      if (open) navigate("/t/" + encodeURIComponent(m.token));
    } catch (e) {
      setActionError({
        id: m.id,
        message: e instanceof Error ? e.message : "Փորձեք կրկին",
      });
    } finally {
      setBusy(undefined);
    }
  };
  return (
    <div className="auth-page">
      <PageHeader title="Նամակներ" description={unread + " չկարդացված նամակ"} />
      <TransferHistory incomingOnly />
      <SegmentedControl
        label="Նամակների զտում"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "Բոլորը" },
          { value: "unread", label: "Չկարդացված" },
        ]}
      />
      {loading ? (
        <div role="status" aria-label="Բեռնվում է">
          <Skeleton height={80} />
          <Skeleton height={80} />
          <Skeleton height={80} />
        </div>
      ) : error ? (
        <>
          <p role="alert">{error.message}</p>
          <Button onClick={refresh}>Կրկին փորձել</Button>
        </>
      ) : !messages?.length ? (
        <EmptyState
          title={
            filter === "unread"
              ? "Չկարդացված նամակներ չկան"
              : "Նամակներ դեռ չկան"
          }
          action={
            filter === "unread" ? (
              <Button variant="ghost" onClick={() => setFilter("all")}>
                Բոլոր նամակները
              </Button>
            ) : (
              <Link to="/">Գտնել միջոցառում</Link>
            )
          }
        />
      ) : (
        <List>
          {messages.map((m) => (
            <ListRow key={m.id}>
              <div className="auth-break">
                <b>{m.subject}</b>
                <span className="auth-meta">
                  {dateTime(m.createdAt)}
                </span>
                <StatusPill tone={m.read ? "neutral" : "accent"}>
                  {m.read ? "Կարդացված" : "Չկարդացված"}
                </StatusPill>
                <div className="auth-actions">
                  {m.token && (
                    <Button
                      variant="secondary"
                      disabled={!!busy}
                      loading={busy === m.id}
                      onClick={() => void read(m, true)}
                    >
                      Բացել Email հղումը
                    </Button>
                  )}
                  {!m.read && (
                    <Button
                      variant="ghost"
                      disabled={!!busy}
                      onClick={() => void read(m)}
                    >
                      Նշել կարդացված
                    </Button>
                  )}
                </div>
                {actionError?.id === m.id && (
                  <p className="auth-error" role="alert">
                    {actionError.message}
                  </p>
                )}
              </div>
            </ListRow>
          ))}
        </List>
      )}
      <StickyActionBar>
        <Button variant="primary" onClick={() => navigate("/tickets")}>
          Իմ տոմսերը
        </Button>
      </StickyActionBar>
    </div>
  );
}
