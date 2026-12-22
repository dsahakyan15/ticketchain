import { useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { User } from "@/store/types";
import { dateTime } from "@/shared/lib/yerevanDate";
import { Button, Field, Input, Skeleton, StatusPill, useToast } from "@/shared/ui";

const statusText = {
  pending: "Սպասում է դիտարկման",
  approved: "Հաստատված է",
  rejected: "Մերժված է",
};

export default function ProfileOrganizer({ user }: { user: User }) {
  const applications = useQuery(() => store.listKycApplications(), [user.id]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const latest = applications.data?.filter((a) => a.userId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt)[0];

  if (applications.loading) return <div role="status" aria-label="Բեռնվում է"><Skeleton height={100} /></div>;
  if (applications.error) return <section role="alert">{applications.error.message}<Button onClick={applications.refresh}>Կրկին փորձել</Button></section>;
  if (user.roles.includes("organizer")) return (
    <section className="profile-panel">
      <StatusPill tone="positive">Կազմակերպիչ</StatusPill>
      <Link to="/organizer">Բացել Կազմակերպիչ բաժինը</Link>
    </section>
  );
  if (latest && (!editing || latest.status === "pending")) return (
    <section className="profile-panel">
      <h2>{latest.organization}</h2>
      <StatusPill tone={latest.status === "rejected" ? "negative" : latest.status === "approved" ? "positive" : "warning"}>
        {statusText[latest.status]}
      </StatusPill>
      <p>ՀՎՀՀ · {latest.taxId}</p>
      <p>Ներկայացված է · {dateTime(latest.createdAt)}</p>
      {latest.note && <p>Մերժման պատճառ՝ {latest.note}</p>}
      {latest.status !== "pending" && (
        <Button variant="primary" onClick={() => setEditing(true)}>Ներկայացնել նոր հայտ</Button>
      )}
    </section>
  );

  return (
    <form
      className="auth-form profile-panel"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          await store.submitKyc({
            organization: String(f.get("organization")).trim(),
            taxId: String(f.get("taxId")).trim(),
            contact: String(f.get("contact")).trim(),
            description: String(f.get("description")).trim(),
          });
          setEditing(false);
          toast({ message: "Կազմակերպչի հայտը ներկայացված է։", tone: "positive" });
        } catch (e) {
          setError(
            e instanceof Error ? e.message : "Փորձեք կրկին",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Կազմակերպչի հայտ</h2>
      <Field label="Կազմակերպության անուն">
        <Input name="organization" defaultValue={latest?.organization} required pattern=".*\S.*" autoFocus />
      </Field>
      <Field label="ՀՎՀՀ" hint="8 թվանշան">
        <Input
          name="taxId"
          defaultValue={latest?.taxId}
          inputMode="numeric"
          pattern="[0-9]{8}"
          maxLength={8}
          required
        />
      </Field>
      <Field label="Կոնտակտային տվյալներ">
        <Input
          name="contact"
          defaultValue={latest?.contact || user.email}
          required
          pattern=".*\S.*"
        />
      </Field>
      <Field label="Գործունեության նկարագրություն">
        <Input name="description" defaultValue={latest?.description} required pattern=".*\S.*" />
      </Field>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      <Button variant="primary" type="submit" loading={busy}>
        Ներկայացնել հայտ
      </Button>
    </form>
  );
}
