import { useState } from "react";
import { moneyVisibility, resale, resaleRange, validResalePrice } from "@/domain";
import { money, place } from "@/entities/ticket";
import { Button, ConfirmDialog, Field, Input, Price, useToast } from "@/shared/ui";
import { store, type Event, type Seat } from "@/store";

export function ResaleBreakdown({ price }: { price: number }) {
  const amounts = resale(price);
  const showProceeds = moneyVisibility("seller").sellerProceeds;
  return (
    <div className="resale-breakdown">
      <dl>
        <dt>Վաճառքի գինը</dt>
        <dd><Price amount={price} /></dd>
        {showProceeds && (
          <>
            <dt>Միջնորդավճար · 7%</dt>
            <dd><Price amount={amounts.fee} /></dd>
            <dt><strong>Դուք կստանաք</strong></dt>
            <dd><strong><Price amount={amounts.seller} /></strong></dd>
          </>
        )}
      </dl>
      {showProceeds && <p className="muted">Գումարը կփոխանցվի միջոցառումից հետո։</p>}
    </div>
  );
}

interface ListTicketPanelProps {
  ticketId: string;
  seat: Seat;
  event: Event;
  onClose: () => void;
}

export default function ListTicketPanel({ ticketId, seat, event, onClose }: ListTicketPanelProps) {
  const group = event.groups.find((item) => item.id === seat.groupId);
  const range = group && resaleRange(group);
  const [price, setPrice] = useState(() =>
    group && range ? String(Math.max(group.price, range.min)) : "",
  );
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();
  if (!group || !range) return <p role="alert">Տոմսի կատեգորիան հասանելի չէ։</p>;

  const amount = Number(price);
  const valid = validResalePrice(amount, group);
  const bounds = `${money(range.min)} – ${money(range.max)}`;
  return (
    <>
      <form
        className="resale-sell"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) setConfirm(true);
        }}
      >
        <Field
          label="Վերավաճառքի գին, ֏"
          hint={bounds}
          error={price && !valid ? `Գինը պետք է լինի ամբողջ թիվ՝ ${bounds}։` : undefined}
        >
          <Input
            type="number"
            inputMode="numeric"
            min={range.min}
            max={range.max}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
        <Field label="Ընտրել գինը">
          <Input
            className="resale-slider"
            type="range"
            min={range.min}
            max={range.max}
            step={1}
            value={Math.min(range.max, Math.max(range.min, amount))}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
        {valid && <ResaleBreakdown price={amount} />}
        <div className="resale-sell-actions">
          <Button type="submit" variant="primary" disabled={!valid}>Շարունակել</Button>
          <Button type="button" onClick={onClose}>Չեղարկել</Button>
        </div>
      </form>
      <ConfirmDialog
        className="account-dialog"
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Դնե՞լ վաճառքի"
        consequences={
          <>
            <p>{event.title} · {place({ place: seat }, event)}</p>
            <ResaleBreakdown price={amount} />
            <p>Վաճառքի ընթացքում տոմսի մուտքն ու փոխանցումը հասանելի չեն լինի։</p>
          </>
        }
        confirmLabel="Դնել վաճառքի"
        danger={false}
        onConfirm={async () => {
          await store.listTicket(ticketId, amount);
          toast({ message: "Տոմսը վաճառքում է։", tone: "positive" });
          onClose();
        }}
      />
    </>
  );
}
