import { Link } from "react-router-dom";
import { StatusPill } from "@/shared/ui";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import "@/shared/styles/system-ui.css";

export default function SystemPage({
  status,
  applicantId,
}: {
  status: 403 | 404;
  applicantId?: string;
}) {
  const restricted = status === 403;

  return (
    <section className="system-page">
      {!restricted && <p className="system-page-code">404</p>}
      <h1>{restricted ? "Մուտքն արգելված է" : "Էջը չի գտնվել"}</h1>
      {restricted && <p>Այս էջը հասանելի չէ ձեր հաշվին։</p>}
      <div className="system-page-actions">
        {restricted && (
          <Link className="btn primary" to="/profile">
            Դեպի հաշիվ
          </Link>
        )}
        <Link className={restricted ? "btn" : "btn primary"} to="/">
          Գլխավոր էջ
        </Link>
      </div>
      {applicantId && <OrganizerApplicationStatus applicantId={applicantId} />}
    </section>
  );
}

function OrganizerApplicationStatus({ applicantId }: { applicantId: string }) {
  const { data } = useQuery(() => store.listKycApplications(), [applicantId]);
  const latest = data
    ?.filter((application) => application.userId === applicantId)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  if (latest?.status !== "pending") return null;

  return (
    <aside className="system-application" aria-label="Կազմակերպչի հայտ">
      <strong>{latest.organization}</strong>
      <StatusPill tone="neutral">Սպասում է ստուգման</StatusPill>
    </aside>
  );
}
