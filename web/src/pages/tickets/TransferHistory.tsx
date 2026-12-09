import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { StatusPill } from "@/shared/ui";
import { store, type TicketTransfer, type TransferStatus } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { date, ReadError } from "./shared";
import "./account.css";

export const transferLabels: Record<TransferStatus, string> = {
  pending: "Սպասում է ընդունման",
  accepted: "Փոխանցված է",
  declined: "Մերժված է",
  revoked: "Հետ է կանչվել",
  expired: "Ժամկետը լրացել է",
};

export default function TransferHistory({ incomingOnly = false }: { incomingOnly?: boolean }) {
  const query = useQuery(() => store.listTransfers());
  if (query.error) return <ReadError error={query.error} retry={query.refresh} />;
  if (!query.data) return null;
  return <TransferHistoryRows transfers={query.data} incomingOnly={incomingOnly} />;
}

export function TransferHistoryRows({
  transfers, incomingOnly = false,
}: {
  transfers: TicketTransfer[];
  incomingOnly?: boolean;
}) {
  const user = useSession();
  if (!user.data) return null;
  const rows = transfers.filter((item) => !incomingOnly || item.senderId !== user.data?.id);
  if (!rows.length) return null;
  return (
    <section id="transfers" className="account-transfer-history">
      <h2>{incomingOnly ? "Տոմսերի հրավերներ" : "Տոմսերի փոխանցումներ"}</h2>
      <ul className="account-panel">
        {rows.map((item) => (
          <li key={item.id}>
            <div>
              <b>{item.eventTitle}</b>
              <span>
                {item.senderId === user.data?.id ? item.email : item.senderName} · {date(item.createdAt)}
              </span>
            </div>
            <StatusPill tone={item.status === "accepted" ? "positive" : "neutral"}>
              {transferLabels[item.status]}
            </StatusPill>
            <Link className="r04-link" to={"/transfer/" + encodeURIComponent(item.id)}>
              Բացել հրավերը <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
