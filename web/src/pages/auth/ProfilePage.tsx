import { ArrowLeft, ChevronRight } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { usdcToAmd } from "@/domain/money";
import { PageHeader, Price, Skeleton } from "@/shared/ui";
import { useSession } from "@/store/react";
import ProfileForm from "./ProfileForm";
import ProfileBalance from "./ProfileBalance";
import ProfileOrganizer from "./ProfileOrganizer";
import ProfileWallets from "./ProfileWallets";
import "./auth.css";
import "../tickets/account.css";

const titles = {
  balance: "Համալրել հաշիվը",
  wallets: "Դրամապանակներ",
  organizer: "Միջոցառումների կազմակերպում",
};

export default function ProfilePage() {
  const { data: user, error } = useSession();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const section = params.get("section") ?? (hash === "#top-up" ? "balance" : null);

  if (error) return <p role="alert">{error.message}</p>;
  if (!user) return <div role="status" aria-label="Բեռնվում է"><Skeleton height={240} /></div>;
  if (section === "balance" || section === "wallets" || section === "organizer") {
    return (
      <div className="auth-page auth-profile">
        <PageHeader title={titles[section]} back={
          <Link className="profile-back" to="/profile"><ArrowLeft size={16} aria-hidden="true" />Պրոֆիլ</Link>
        } />
        {section === "balance" && <ProfileBalance user={user} />}
        {section === "wallets" && <ProfileWallets user={user} />}
        {section === "organizer" && <ProfileOrganizer user={user} />}
      </div>
    );
  }

  return (
    <div className="auth-page auth-profile">
      <PageHeader title="Պրոֆիլ" />
      <div className="account-profile-identity">
        <span className="account-profile-avatar" aria-hidden="true">
          {user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
        </span>
        <div>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
      </div>
      <div className="profile-overview">
        <section className="profile-panel" aria-label="Հաշվի տվյալներ">
          <ProfileForm key={user.id} user={user} />
          {user.demo && <p className="auth-meta">Դեմո հաշիվ</p>}
        </section>
        <section className="profile-panel">
          <h2>Մնացորդը</h2>
          <Price className="auth-metric" amount={usdcToAmd(user.balance)} />
          <Link to="?section=balance">Համալրել</Link>
        </section>
      </div>
      <nav className="profile-links" aria-label="Հաշվի բաժիններ">
        <Link to="/tickets">Իմ տոմսերը <ChevronRight size={18} aria-hidden="true" /></Link>
        <Link to="?section=wallets">{titles.wallets} <ChevronRight size={18} aria-hidden="true" /></Link>
        <Link to="?section=organizer">{titles.organizer} <ChevronRight size={18} aria-hidden="true" /></Link>
      </nav>
    </div>
  );
}
