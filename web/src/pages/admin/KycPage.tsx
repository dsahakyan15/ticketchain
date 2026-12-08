import { ArrowLeft } from "lucide-react";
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
  useToast,
} from "@/components/ui";
import { QueryState, dateTime, message } from "./shared";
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
    <div className="r08 r08-kyc">
      <PageHeader title={k ? "Հայտի ստուգում" : "Կազմակերպիչների ստուգում"} />
      <QueryState {...query} retry={query.refresh} />
      {!query.loading &&
        !query.error &&
        (k ? (
          <section className="r08-detail" aria-labelledby="application-title">
            <Button variant="ghost" disabled={busy} onClick={close}>
              <ArrowLeft size={16} aria-hidden="true" />
              Հայտերի ցանկ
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
            <div className="r08-application">
              <section
                className="r08-panel"
                aria-label="Կազմակերպության տվյալներ"
              >
                <h2>Կազմակերպության տվյալներ</h2>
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
              </section>
              <section className="r08-panel" aria-label="Որոշում">
                <h2>Որոշում</h2>
                {k.status !== "pending" && <p>{labels[k.status]}</p>}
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
                    <div className="r08-decision-actions">
                      <Button
                        variant="danger"
                        disabled={busy || !note.trim()}
                        onClick={() => void review(false)}
                      >
                        Մերժել հայտը
                      </Button>

                      <Button
                        variant="primary"
                        loading={busy}
                        onClick={() => void review(true)}
                      >
                        Հաստատել
                      </Button>
                    </div>
                  </>
                )}
              </section>
            </div>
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
            {applications.length > 0 && (
              <div className="r08-desktop">
                <table className="r08-table">
                  <thead>
                    <tr>
                      <th scope="col">Կազմակերպություն</th>
                      <th scope="col">Հայտատու</th>
                      <th scope="col">Ստացվել է</th>
                      <th scope="col">Կարգավիճակ</th>
                      <th scope="col">
                        <span className="sr-only">Գործողություն</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((application) => (
                      <tr key={application.id}>
                        <td>
                          <strong>{application.organization}</strong>
                          <small>ՀՎՀՀ {application.taxId}</small>
                        </td>
                        <td>
                          {query.data?.users.find(
                            (u) => u.id === application.userId,
                          )?.name || application.userId}
                        </td>
                        <td>{dateTime(application.createdAt)}</td>
                        <td>
                          <StatusPill
                            tone={
                              application.status === "approved"
                                ? "positive"
                                : application.status === "rejected"
                                  ? "negative"
                                  : "warning"
                            }
                          >
                            {labels[application.status]}
                          </StatusPill>
                        </td>
                        <td>
                          <Button
                            aria-label={
                              "Դիտել " + application.organization + " հայտը"
                            }
                            variant="ghost"
                            onClick={() => setSelected(application.id)}
                          >
                            Բացել
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="r08-mobile">
              <List>
                {applications.map((k) => (
                  <ListRow
                    key={k.id}
                    trailing={
                      <Button
                        aria-label={"Դիտել " + k.organization + " հայտը"}
                        variant="ghost"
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
            </div>
            {!applications.length && (
              <EmptyState
                title={
                  status === "pending"
                    ? "Սպասող հայտեր չկան։"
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
