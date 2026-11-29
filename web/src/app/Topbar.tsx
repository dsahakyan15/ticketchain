import { useNavigate } from "react-router-dom";
import { useSession } from "@/store/react";
import UserMenu from "./UserMenu";
export default function Topbar({ toggle }: { toggle: () => void }) {
  const { data: user } = useSession(),
    navigate = useNavigate();
  return (
    <header className="topbar">
      <button className="btn menu-toggle" onClick={toggle} aria-label="Մենյու">
        ☰
      </button>
      <input
        className="input search"
        type="search"
        placeholder="Որոնել միջոցառում կամ վայր"
        aria-label="Որոնում"
        onKeyDown={(e) => {
          if (e.key === "Enter")
            navigate("/?q=" + encodeURIComponent(e.currentTarget.value));
        }}
      />
      <span className="spacer" />
      {user && (
        <div className="wallet">
          <div className="addr">
            <b>
              {user.wallets[0].address.slice(0, 4)}…
              {user.wallets[0].address.slice(-4)}
            </b>
            <span>{user.balance.toFixed(2)} mock-USDC</span>
          </div>
        </div>
      )}
      <UserMenu />
    </header>
  );
}
