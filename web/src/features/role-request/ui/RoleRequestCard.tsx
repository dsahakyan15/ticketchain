import { useState } from "react";
import { store } from "@/store";
import type { RoleRequest, User } from "@/store/types";
import { dateTime } from "@/shared/lib/yerevanDate";
import { Button, ConfirmDialog, StatusPill, useToast } from "@/shared/ui";
import { requestRoleNames } from "../model/roles";

const statusText = {
  pending: "Սպասում է որոշման",
  approved: "Հաստատված է",
  rejected: "Մերժված է",
} as const;

/** An application as the admin sees it in the inbox, with the decision buttons. */
export default function RoleRequestCard({
  request,
  applicant,
}: {
  request: RoleRequest;
  applicant?: User;
}) {
  const [busy, setBusy] = useState(false),
    [rejecting, setRejecting] = useState(false),
    [error, setError] = useState("");
  const toast = useToast();
  const role = requestRoleNames[request.role];
  const fullName = `${request.firstName} ${request.lastName}`;
  async function decide(approve: boolean) {
    setBusy(true);
    setError("");
    try {
      await store.reviewRoleRequest(request.id, approve);
      toast({
        message: approve
          ? `${fullName} · ${role} դերը տրված է։`
          : `${fullName} · հայտը մերժված է։`,
        tone: "positive",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Որոշումը չպահպանվեց․ փորձեք կրկին։");
      throw e;
    } finally {
      setBusy(false);
    }
  }
  const rows: [string, string | undefined][] = [
    ["Անուն Ազգանուն", fullName],
    ["Էլ․ հասցե", request.email],
    ["Հեռախոս", request.phone],
    ...(request.role === "organizer"
      ? ([
          ["Կազմակերպություն", request.organization],
          ["ՀՎՀՀ", request.taxId],
          ["Գործունեություն", request.activity],
        ] as [string, string | undefined][])
      : ([
          ["Քաղաք", request.city],
          ["Փորձ", request.experience],
        ] as [string, string | undefined][])),
  ];
  return (
    <section className="role-request-card" aria-label={`${role} դերի հայտ · ${fullName}`}>
      <div className="role-request-head">
        <span>
          Պահանջվող դեր՝ <b>{role}</b>
        </span>
        <StatusPill
          tone={
            request.status === "approved"
              ? "positive"
              : request.status === "rejected"
                ? "negative"
                : "warning"
          }
        >
          {statusText[request.status]}
        </StatusPill>
      </div>
      <p className="auth-meta">
        Օգտատեր՝ {applicant ? `${applicant.name} · ${applicant.email}` : request.userId}
        {" · "}
        {dateTime(request.createdAt)}
      </p>
      <dl className="role-request-details">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
      {request.status === "pending" && (
        <div className="auth-actions">
          <Button variant="primary" loading={busy} disabled={busy} onClick={() => void decide(true).catch(() => {})}>
            Հաստատել
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setRejecting(true)}>
            Մերժել
          </Button>
        </div>
      )}
      {error && !rejecting && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title="Մերժե՞լ հայտը"
        consequences={`${fullName} օգտատիրոջ դերերը չեն փոխվի։ Նա կստանա նամակ մերժման մասին։`}
        confirmLabel="Մերժել հայտը"
        danger
        onConfirm={() => decide(false)}
      />
    </section>
  );
}
