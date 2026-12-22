import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { dateTime } from "@/shared/lib/yerevanDate";
import { useQuery, useSession } from "@/store/react";
import { RoleRequestActions, RoleRequestCard } from "@/features/role-request";
import {
  Button,
  EmptyState,
  List,
  ListRow,
  PageHeader,
  SegmentedControl,
  Skeleton,
  StatusPill,
  useToast,
} from "@/shared/ui";
import type { Mail } from "@/store/types";
import "./auth.css";
import TransferHistory from "../tickets/TransferHistory";
export default function InboxPage() {
  const { data: mail, error, loading, refresh } = useQuery(() => store.inbox()),
    [filter, setFilter] = useState<"all" | "unread">("all"),
    [busy, setBusy] = useState<string>(),
    [actionError, setActionError] = useState<{ id: string; message: string }>();
  const { data: user } = useSession();
  const isAdmin = !!user?.roles.includes("admin");
  const requests = useQuery(() => store.listRoleRequests(), [user?.id]);
  const users = useQuery(
    () => (isAdmin ? store.listUsers() : Promise.resolve([])),
    [isAdmin],
  );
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
    <div className="auth-page auth-inbox">
      <PageHeader title="Ծանուցումներ" description={unread + " չկարդացված նամակ"} />
      <TransferHistory incomingOnly />
      <div className="inbox-toolbar">
        <SegmentedControl
          label="Նամակների զտում"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Բոլորը" },
            { value: "unread", label: "Չկարդացված" },
          ]}
        />
        {user && <RoleRequestActions user={user} requests={requests.data ?? []} />}
      </div>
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
        <List className="mail-rows">
          {messages.map((m) => (
            <ListRow key={m.id}>
              <div className="mail-row">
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
                      variant="primary"
                      disabled={!!busy}
                      loading={busy === m.id}
                      onClick={() => void read(m, true)}
                    >
                      Բացել տոմսը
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
                {m.roleRequestId && (() => {
                  const request = requests.data?.find((r) => r.id === m.roleRequestId);
                  return request ? (
                    <RoleRequestCard
                      request={request}
                      applicant={users.data?.find((u) => u.id === request.userId)}
                    />
                  ) : null;
                })()}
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
      <Link className="inbox-tickets" to="/tickets">
        Իմ տոմսերը <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
