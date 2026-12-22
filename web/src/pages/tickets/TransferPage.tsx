import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { EventArtwork } from "@/entities/event";
import { Button, ConfirmDialog, Input, PageHeader, StatusPill, useToast } from "@/shared/ui";
import { store, StoreError, type TicketTransfer } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { date, LoadingTicket, message, ReadError, seatLabel } from "./shared";
import { transferLabels } from "./TransferHistory";
import "./account.css";

const closedTitle: Record<Exclude<TicketTransfer["status"], "pending">, string> = {
  accepted: "Տոմսը փոխանցվել է",
  declined: "Հրավերը մերժված է",
  revoked: "Հրավերը հետ է կանչվել",
  expired: "Հրավերի ժամկետը լրացել է",
};

export default function TransferPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const user = useSession();
  const query = useQuery(() => store.getTransfer(id), [id]);
  const [result, setResult] = useState<TicketTransfer>();
  const transfer = result?.id === id ? result : query.data;
  const event = useQuery(
    () => transfer ? store.getEvent(transfer.eventId) : Promise.resolve(null),
    [transfer?.eventId],
  );
  const [confirm, setConfirm] = useState<"accept" | "decline" | "revoke">();
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState("");

  if (query.error) {
    const forbidden = query.error instanceof StoreError && query.error.code === "FORBIDDEN";
    return (
      <div className="account-screen">
        <PageHeader title="Տոմսի փոխանցում" />
        {forbidden ? (
          <div className="account-panel account-form">
            <p>Հրավերը բացելու համար մուտք գործեք հրավիրված էլ․ հասցեով։</p>
            {switchError && <p className="account-error" role="alert">{switchError}</p>}
            <div className="account-actions">
              <Button loading={switching} onClick={async () => {
                setSwitching(true);
                try {
                  await store.signOut();
                  navigate("/login", { replace: true, state: { from: location.pathname } });
                } catch (e) {
                  setSwitchError(message(e));
                } finally {
                  setSwitching(false);
                }
              }}>
                Փոխել հաշիվը
              </Button>
            </div>
          </div>
        ) : <ReadError error={query.error} retry={query.refresh} />}
      </div>
    );
  }

  if (!transfer || transfer.id !== id || !user.data) return <LoadingTicket />;
  const sender = transfer.senderId === user.data.id;
  const pending = transfer.status === "pending";
  const delivery = location.state?.delivery ?? transfer.delivery;
  const title = transfer.status === "pending"
    ? sender ? "Հրավերն ուղարկված է" : "Ստացել եք տոմսի հրավեր"
    : closedTitle[transfer.status];
  const ticketPath = "/tickets/" + encodeURIComponent(transfer.ticketId);
  const invitationUrl = new URL(location.pathname, window.location.origin).href;
  const action = confirm === "accept" ? "Ընդունել տոմսը" : confirm === "decline" ? "Մերժել" : "Հետ կանչել";

  async function resolve() {
    try {
      if (confirm === "accept") {
        await store.acceptTransfer(id);
        toast({ message: "Տոմսն ավելացվել է ձեր հաշվին։", tone: "positive" });
        navigate("/tickets", { replace: true });
      } else if (confirm === "decline") {
        setResult(await store.declineTransfer(id));
      } else if (confirm === "revoke") {
        setResult(await store.revokeTransfer(id));
      }
    } catch (e) {
      query.refresh();
      throw e;
    }
  }

  return (
    <div className="account-screen">
      <PageHeader
        title={title}
        back={<Link className="r04-link account-icon-link" to="/tickets"><ArrowLeft size={18} aria-hidden="true" /> Իմ տոմսերը</Link>}
      />
      <div className="account-columns">
        <section className="account-panel account-form">
          <div>
            <StatusPill tone={transfer.status === "accepted" ? "positive" : "neutral"}>
              {transferLabels[transfer.status]}
            </StatusPill>
          </div>
          <dl className="account-pairs">
            <dt>{sender ? "Ստացող" : "Ուղարկող"}</dt>
            <dd>{sender ? transfer.email : transfer.senderName}</dd>
            {pending && <><dt>Վավեր է մինչև</dt><dd>{date(transfer.expiresAt)}</dd></>}
          </dl>
          {pending && sender && (
            <>
              <p>Մինչև ընդունումը տոմսը մնում է ձեր հաշվին։</p>
              {delivery === "email" ? (
                <p>Հրավերը փոխանցվել է ստացողի էլ․ հասցեին։</p>
              ) : (
                <>
                  <p>{delivery === "failed"
                    ? "Էլ․ նամակը չի առաքվել։ Ստացողը կարող է բացել հրավերը «Իմ տոմսերը» և «Ծանուցումներ» բաժիններից կամ այս հղումով։"
                    : "Փորձնական ռեժիմում հրավերը հասանելի է ստացողի «Իմ տոմսերը» և «Ծանուցումներ» բաժիններում։"}</p>
                  <FieldForCopy url={invitationUrl} />
                </>
              )}
            </>
          )}
          {transfer.status === "declined" && (
            <p>Ստացողը մերժել է հրավերը։ Տոմսը մնում է ուղարկողի հաշվին։</p>
          )}
          {transfer.status === "revoked" && (
            <p>Հրավերը հետ է կանչվել։ Տոմսը մնում է ուղարկողի հաշվին։</p>
          )}
          {transfer.status === "expired" && (
            <p>Այս հրավերն այլևս չի գործում։</p>
          )}
          {transfer.status === "accepted" && sender && (
            <p>Ստացողն ընդունել է տոմսը։</p>
          )}
          <div className="account-actions">
            {pending && sender && <Button onClick={() => setConfirm("revoke")}>Հետ կանչել հրավերը</Button>}
            {pending && !sender && (
              <>
                <Button variant="primary" onClick={() => setConfirm("accept")}>Ընդունել տոմսը</Button>
                <Button onClick={() => setConfirm("decline")}>Մերժել</Button>
              </>
            )}
            {!pending && sender && transfer.status !== "accepted" && (
              <Link className="account-button" to={ticketPath}>Վերադառնալ տոմսին</Link>
            )}
            {!pending && !sender && transfer.status === "accepted" && (
              <Link className="account-button account-button--primary" to={ticketPath}>Բացել տոմսը</Link>
            )}
            {!pending && (!sender || transfer.status === "accepted") && (
              <Link className="account-button" to="/tickets">Իմ տոմսերը</Link>
            )}
          </div>
        </section>
        <section className="account-panel account-ticket-summary">
          {event.data && <EventArtwork className="account-transfer-cover" event={event.data} />}
          <h2>{transfer.eventTitle}</h2>
          <p>{transfer.eventVenue}</p>
          <p>{date(transfer.eventStartsAt)}</p>
          <p>{seatLabel(transfer.seat, transfer.eventId)}</p>
        </section>
      </div>
      <ConfirmDialog
        open={!!confirm && pending}
        className="account-dialog"
        title={confirm === "accept" ? "Ընդունե՞լ տոմսը" : confirm === "decline" ? "Մերժե՞լ հրավերը" : "Հետ կանչե՞լ հրավերը"}
        consequences={confirm === "accept" ? "Տոմսը կավելացվի ձեր հաշվին։" : "Տոմսը կմնա ուղարկողի հաշվին։"}
        confirmLabel={action}
        danger={false}
        onClose={() => setConfirm(undefined)}
        onConfirm={resolve}
      />
    </div>
  );
}

function FieldForCopy({ url }: { url: string }) {
  const toast = useToast();
  return (
    <div className="account-copy">
      <Input readOnly value={url} aria-label="Հրավերի հղում" onFocus={(event) => event.target.select()} />
      <Button onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          toast({ message: "Հղումը պատճենված է։", tone: "positive" });
        } catch {
          toast({ message: "Ընտրեք և պատճենեք հղումը դաշտից։" });
        }
      }}>
        Պատճենել հղումը
      </Button>
    </div>
  );
}
