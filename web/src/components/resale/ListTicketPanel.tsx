export interface ListTicketPanelProps {
  ticketId: string;
  onListed?: () => void;
}
export default function ListTicketPanel(_props: ListTicketPanelProps) {
  return (
    <section className="panel">
      <h2>Վերավաճառք</h2>
    </section>
  );
}
