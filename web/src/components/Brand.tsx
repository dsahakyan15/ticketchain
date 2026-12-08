import { Link } from "react-router-dom";
export default function Brand({ onClick }: { onClick?: () => void }) {
  return <Link className="studio-wordmark" to="/" onClick={onClick} aria-label="TicketChain · Գլխավոր">TicketChain</Link>;
}
