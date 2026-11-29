import { useState } from "react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import {
  Button,
  EmptyState,
  Field,
  Input,
  List,
  ListRow,
  PageHeader,
  Select,
  StatusPill,
  StickyActionBar,
  useToast,
} from "@/components/ui";
import { AdminNav, QueryState, dateTime, message } from "./shared";
const labels = {
  pending: "Սպասում է",
  approved: "Հաստատված",
  rejected: "Մերժված",
};
export default function KycPage() {
  const query = useQuery(async () => {
    const [applications, users] = await Promise.all([
      store.listKycApplications(),
      store.listUsers(),
    ]);
    return { applications, users };
  });
  const [status, setStatus] = useState("pending"),
    [selected, setSelected] = useState<string>(),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const toast = useToast();
  const applications = (query.data?.applications || [])
    .filter((k) => !status || k.status === status)
    .sort((a, b) => a.createdAt - b.createdAt);
  const k = query.data?.applications.find((k) => k.id === selected);
  const user = query.data?.users.find((u) => u.id === k?.userId);
  function close() {
    setSelected(undefined);
    setNote("");
    setError("");
  }
  async function review(approve: boolean) {
    if (!k || busy) return;
    if (!approve && !note.trim()) {
      setError("Նշեք մերժման պատճառը։");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await store.reviewKyc(k.id, approve, approve ? undefined : note.trim());
      toast({
        message: approve
          ? "Հայտը հաստատված է․ կազմակերպչի դերը տրված է։"
          : "Հայտը մերժված է։",
        tone: "positive",
      });
      close();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="r08">
      <PageHeader title="KYC հայտեր" description="Կազմակերպիչների ստուգում" />
      <AdminNav />
      <QueryState {...query} retry={query.refresh} />
      {!query.loading &&
        !query.error &&
        (k ? (
          <section className="r08-detail" aria-labelledby="application-title">
            <Button variant="ghost" disabled={busy} onClick={close}>
              ← Հայտերի ցանկ
            </Button>
            <div className="r08-section-heading">
              <h2 id="application-title">{k.organization}</h2>
              <StatusPill
                tone={
                  k.status === "pending"
                    ? "warning"
                    : k.status === "approved"
                      ? "positive"
                      : "negative"
                }
              >
                {labels[k.status]}
              </StatusPill>
            </div>
            <dl className="r08-facts">
              <div>
                <dt>Հայտատու</dt>
                <dd>
                  {user?.name || k.userId}
                  <small>{user?.email}</small>
                </dd>
              </div>
              <div>
                <dt>ՀՎՀՀ</dt>
                <dd>{k.taxId}</dd>
              </div>
              <div>
                <dt>Ներկայացված է</dt>
                <dd>{dateTime(k.createdAt)}</dd>
              </div>
              <div>
                <dt>Կոնտակտ</dt>
                <dd>{k.contact || "—"}</dd>
              </div>
              <div>
                <dt>Նկարագրություն</dt>
                <dd>{k.description || "—"}</dd>
              </div>
            </dl>
            <h2>Փաստաթղթեր</h2>
            {k.documents?.length ? (
              <List>
                {k.documents.map((d, i) => (
                  <ListRow key={i}>
                    <span className="r08-wrap">{d}</span>
                  </ListRow>
                ))}
              </List>
            ) : (
              <p className="r08-muted">Փաստաթղթեր չեն ներկայացվել։</p>
            )}
            {k.note && <p>Մերժման պատճառ՝ {k.note}</p>}
            {k.status === "pending" && (
              <>
                <Field
                  label="Մերժման պատճառ"
                  hint="Պարտադիր է միայն մերժելիս։"
                  error={error || undefined}
                >
                  <Input
                    value={note}
                    disabled={busy}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </Field>
                <div className="r08-reject">
                  <Button
                    variant="danger"
                    disabled={busy || !note.trim()}
                    onClick={() => void review(false)}
                  >
                    Մերժել հայտը
                  </Button>
                </div>
                <StickyActionBar>
                  <span>{k.organization}</span>
                  <Button
                    variant="primary"
                    loading={busy}
                    onClick={() => void review(true)}
                  >
                    Հաստատել
                  </Button>
                </StickyActionBar>
              </>
            )}
          </section>
        ) : (
          <>
            <div className="r08-toolbar">
              <Field label="Հայտի կարգավիճակ">
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="pending">Սպասում է</option>
                  <option value="approved">Հաստատված</option>
                  <option value="rejected">Մերժված</option>
                  <option value="">Բոլորը</option>
                </Select>
              </Field>
              <span>{applications.length} հայտ · հնից նոր</span>
            </div>
            <List>
              {applications.map((k) => (
                <ListRow
                  key={k.id}
                  trailing={
                    <Button
                      aria-label={"Դիտել " + k.organization + " հայտը"}
                      onClick={() => setSelected(k.id)}
                    >
                      Դիտել
                    </Button>
                  }
                >
                  <strong>{k.organization}</strong>
                  <small>
                    ՀՎՀՀ {k.taxId} · {dateTime(k.createdAt)}
                  </small>
                  <StatusPill
                    tone={
                      k.status === "pending"
                        ? "warning"
                        : k.status === "approved"
                          ? "positive"
                          : "negative"
                    }
                  >
                    {labels[k.status]}
                  </StatusPill>
                </ListRow>
              ))}
            </List>
            {!applications.length && (
              <EmptyState
                title={
                  status === "pending"
                    ? "Սպասող KYC հայտեր չկան։"
                    : "Այս կարգավիճակով հայտեր չկան։"
                }
                action={
                  status ? (
                    <Button onClick={() => setStatus("")}>Բոլոր հայտերը</Button>
                  ) : undefined
                }
              />
            )}
          </>
        ))}
    </div>
  );
}
