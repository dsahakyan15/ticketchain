import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Dialog, Field, Input, PageHeader, Price } from "@/shared/ui";
import { useNow } from "@/components/Countdown";
import { normalizeTransferEmail, transferEmailError } from "@/domain/transfer";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import { date, LoadingTicket, message, place, ReadError } from "./shared";
import "./account.css";

export default function TransferInvitePage() {
  const { id = "" } = useParams();
  const user = useSession();
  const query = useQuery(() => store.getTicketView(id), [id]);
  const navigate = useNavigate();
  const now = useNow();
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ticketPath = "/tickets/" + encodeURIComponent(id);

  if (query.error) return <ReadError error={query.error} retry={query.refresh} />;
  if (!query.data || !user.data) return <LoadingTicket />;

  const { ticket, event, pass, transfer } = query.data;
  const available =
    ticket.status === "Active" &&
    !ticket.refunded &&
    !event.cancelled &&
    now < event.startsAt &&
    !pass?.active &&
    !transfer;
  const invalid = transferEmailError(email, user.data.email);

  async function send() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const invitation = await store.inviteTransfer(id, normalizeTransferEmail(email));
      navigate("/transfer/" + encodeURIComponent(invitation.id), {
        replace: true,
        state: { delivery: invitation.delivery },
      });
    } catch (e) {
      setError(message(e));
      query.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-screen account-invite">
      <PageHeader
        title="Փոխանցել տոմսը"
        back={<Link className="r04-link account-icon-link" to={ticketPath}><ArrowLeft size={18} aria-hidden="true" /> Վերադառնալ տոմսին</Link>}
      />
      <div className="account-columns">
        {available ? (
          <form
            className="account-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              setTouched(true);
              if (!invalid) setConfirm(true);
            }}
          >
            <Field
              label="Ստացողի էլ․ հասցե"
              hint="Ստացողը պետք է ընդունի հրավերը։"
              error={touched ? invalid : undefined}
            >
              <Input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onBlur={() => setTouched(!!email)}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>
            <div className="account-actions">
              <Button variant="primary" type="submit" disabled={!email || (touched && !!invalid)}>
                Շարունակել
              </Button>
              <Link className="account-button" to={ticketPath}>Չեղարկել</Link>
            </div>
          </form>
        ) : (
          <div className="account-panel">
            <p>Այս տոմսը հիմա հնարավոր չէ փոխանցել։</p>
            {transfer && (
              <Link className="r04-link" to={"/transfer/" + encodeURIComponent(transfer.id)}>
                Տեսնել սպասող հրավերը
              </Link>
            )}
          </div>
        )}
        <section className="account-panel account-ticket-summary" aria-label="Տոմսի տվյալներ">
          <h2>{event.title}</h2>
          <p>{event.venue}</p>
          <p>{date(event.startsAt)}</p>
          <p>{place(ticket, event)}</p>
          <p className="account-total">
            Սկզբնական արժեքը <Price amount={ticket.paid} />
          </p>
        </section>
      </div>
      <Dialog
        title="Հաստատե՞լ փոխանցումը"
        className="account-dialog"
        open={confirm}
        onClose={() => { if (!busy) setConfirm(false); }}
      >
        <dl className="account-pairs">
          <dt>Ստացող</dt>
          <dd>{normalizeTransferEmail(email)}</dd>
          <dt>Տոմս</dt>
          <dd>{event.title} · {place(ticket, event)}</dd>
        </dl>
        <p>Տոմսը կփոխանցվի, երբ ստացողն ընդունի հրավերը։</p>
        {error && <p className="account-error" role="alert">{error}</p>}
        <footer>
          <Button disabled={busy} onClick={() => setConfirm(false)}>Չեղարկել</Button>
          <Button variant="primary" loading={busy} onClick={() => void send()}>
            Ուղարկել հրավերը
          </Button>
        </footer>
      </Dialog>
    </div>
  );
}
