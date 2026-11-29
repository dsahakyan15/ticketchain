import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
import {
  moneyVisibility,
  resale,
  resaleRange,
  salesOpen,
  validResalePrice,
} from "@/domain";
import {
  Badge,
  Button,
  ConfirmDialog,
  Field,
  Input,
  Price,
  Skeleton,
  StickyActionBar,
  useToast,
} from "@/components/ui";
import { amd, errorText } from "./presentation";
import "@/pages/market/market.css";

export interface ListTicketPanelProps {
  ticketId: string;
}
export default function ListTicketPanel({ ticketId }: ListTicketPanelProps) {
  const id = useId(),
    session = useSession(),
    toast = useToast();
  const query = useQuery(async () => {
    const ticket = await store.getTicket(ticketId);
    const [event, pass, listings] = await Promise.all([
      store.getEvent(ticket.eventId),
      store.getOfflinePass(ticketId),
      store.listMarket(),
    ]);
    return {
      ticket,
      event,
      pass,
      listing: listings.find((l) => l.ticketId === ticketId),
    };
  }, [ticketId]);
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"list" | "delist">();
  const [now, setNow] = useState(Date.now());
  const data = query.data;
  const group = data?.event.groups.find(
    (g) => g.id === data.ticket.place.groupId,
  );
  useEffect(() => {
    setPrice(group ? String(group.price) : "");
    setError("");
    setConfirm(undefined);
  }, [ticketId, group?.price]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (data && data.ticket.ownerId !== session.data?.id) return null;
  const reason =
    data &&
    (data.ticket.refunded
      ? "Տոմսի գումարը վերադարձված է։"
      : data.ticket.status === "Burned"
        ? "Օգտագործված տոմսը հնարավոր չէ վերավաճառել։"
        : data.event.cancelled
          ? "Միջոցառումը չեղարկված է։"
          : now >= data.event.startsAt
            ? "Վերավաճառքը փակված է։"
            : data.pass?.active
              ? "Նախ հետ կանչեք օֆլայն անցաթուղթը։"
              : !salesOpen(data.event, now)
                ? "Վաճառքը դեռ չի սկսվել։"
                : "");
  const range = group && resaleRange(group);
  const valid = !!group && validResalePrice(Number(price), group);
  async function update() {
    try {
      const fresh = await store.getSession();
      if (!fresh || fresh.id !== data?.ticket.ownerId)
        throw new Error("Հաշիվը փոխվել է։ Կրկին փորձեք։");
      if (confirm === "delist") await store.delistTicket(ticketId);
      else await store.listTicket(ticketId, Number(price));
      toast({
        message:
          confirm === "delist"
            ? "Տոմսը հանված է վաճառքից։"
            : "Տոմսը վաճառքում է։",
        tone: "positive",
      });
      query.refresh();
    } catch (e) {
      setError(errorText(e));
      throw e;
    }
  }
  return (
    <section className="resale-sell" aria-labelledby={id}>
      <h2 id={id}>Վերավաճառք</h2>
      {query.loading && (
        <div role="status" aria-label="Տվյալները բեռնվում են">
          <Skeleton height={160} />
        </div>
      )}
      {query.error && (
        <div role="alert">
          {errorText(query.error)}{" "}
          <Button onClick={query.refresh}>Կրկին փորձել</Button>
        </div>
      )}
      {data &&
        group &&
        range &&
        (session.data?.needsOnboarding ? (
          <Link to="/onboarding">Լրացնել տվյալները</Link>
        ) : reason ? (
          <p>{reason}</p>
        ) : data.ticket.status === "Listed" ? (
          <>
            <Badge>Վաճառքում է</Badge>
            <Price amount={data.listing?.price ?? Number(price)} />
            {moneyVisibility("seller").sellerProceeds && (
              <p>
                Դուք կստանաք{" "}
                <Price
                  amount={resale(data.listing?.price ?? Number(price)).seller}
                />{" "}
                միջոցառման ավարտից հետո։
              </p>
            )}
            <p className="resale-meta">QR-ը և Email հղումը սառեցված են։</p>
            {data.listing?.held ? (
              <Badge tone="warning">Ամրագրված է մասնակցի կողմից</Badge>
            ) : (
              <Button variant="secondary" onClick={() => setConfirm("delist")}>
                Հանել վաճառքից
              </Button>
            )}
          </>
        ) : (
          <form
            className="resale-sell"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (!valid) {
                setError(
                  `Գինը պետք է լինի ամբողջ թիվ՝ ${amd(range.min)} – ${amd(range.max)}։`,
                );
                return;
              }
              setError("");
              setConfirm("list");
            }}
          >
            <Field
              label="Վերավաճառքի գին, ֏"
              hint={`${amd(range.min)} – ${amd(range.max)}`}
              error={error}
            >
              <Input
                type="number"
                inputMode="numeric"
                min={range.min}
                max={range.max}
                step={1}
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError("");
                }}
              />
            </Field>
            <Field label="Ընտրել գինը">
              <Input
                className="resale-slider"
                type="range"
                min={range.min}
                max={range.max}
                step={1}
                value={Math.min(
                  range.max,
                  Math.max(range.min, Number(price) || range.min),
                )}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError("");
                }}
              />
            </Field>
            {valid && moneyVisibility("seller").sellerProceeds && (
              <p>
                Դուք կստանաք <Price amount={resale(Number(price)).seller} />{" "}
                միջոցառման ավարտից հետո։
              </p>
            )}
            <StickyActionBar>
              <Price amount={valid ? Number(price) : 0} />
              <Button type="submit" variant="primary">
                Դնել վաճառքի
              </Button>
            </StickyActionBar>
          </form>
        ))}
      {error && data?.ticket.status === "Listed" && <p role="alert">{error}</p>}
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(undefined)}
        title={confirm === "delist" ? "Հանե՞լ վաճառքից" : "Դնե՞լ վաճառքի"}
        consequences={
          confirm === "delist"
            ? "Հայտարարությունը կհեռացվի։ QR-ը և Email հղումը կրկին կգործեն։"
            : "Մասնակիցը կկարողանա գնել տոմսը։ Մինչ այդ QR-ը, Email հղումը և օֆլայն անցաթուղթը հասանելի չեն լինի։"
        }
        confirmLabel={confirm === "delist" ? "Հանել վաճառքից" : "Դնել վաճառքի"}
        danger={false}
        onConfirm={update}
      />
    </section>
  );
}
