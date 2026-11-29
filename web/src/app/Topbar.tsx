import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { useSession } from "@/store/react";
import type { User, Wallet } from "@/store/types";
import { usdcToAmd } from "@/domain";
import { IconButton, Input, Price } from "@/components/ui";
import UserMenu from "./UserMenu";
/** R01a compatibility: tolerate an address, a wallet object, or no active wallet. */
export function activeWallet(user: User): Wallet | undefined {
  const active = (user as unknown as { activeWallet?: string | Wallet })
    .activeWallet;
  const address = typeof active === "string" ? active : active?.address;
  return (
    user.wallets.find((wallet) => wallet.address === address) ?? user.wallets[0]
  );
}
export default function Topbar({
  toggle,
  menuOpen,
}: {
  toggle: () => void;
  menuOpen: boolean;
}) {
  const { data: user } = useSession(),
    navigate = useNavigate(),
    location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchOpen) search.current?.focus();
  }, [searchOpen]);
  const wallet = user && activeWallet(user);
  return (
    <header className="topbar">
      <IconButton
        className="menu-toggle"
        aria-label="Մենյու"
        aria-expanded={menuOpen}
        aria-controls="shell-navigation"
        onClick={toggle}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </IconButton>
      <IconButton
        className="mobile-search-toggle"
        aria-label="Որոնում"
        aria-expanded={searchOpen}
        aria-controls="shell-search"
        onClick={() => setSearchOpen(!searchOpen)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="6" />
          <path d="m15 15 5 5" />
        </svg>
      </IconButton>
      <form
        id="shell-search"
        role="search"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setSearchOpen(false);
            document
              .querySelector<HTMLButtonElement>(".mobile-search-toggle")
              ?.focus();
          }
        }}
        className={"shell-search" + (searchOpen ? " is-open" : "")}
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("q");
          navigate("/?q=" + encodeURIComponent(String(value ?? "")));
          setSearchOpen(false);
        }}
      >
        <Input
          ref={search}
          key={location.search}
          name="q"
          type="search"
          defaultValue={new URLSearchParams(location.search).get("q") ?? ""}
          placeholder="Միջոցառում կամ վայր"
          aria-label="Որոնել միջոցառում կամ վայր"
        />
      </form>
      <span className="spacer" />
      {user && (
        <div className="wallet">
          {(user.balance > 0 ||
            user.roles.length === 1 ||
            !!user.ticketCount) && (
            <div className="addr">
              <Price amount={usdcToAmd(user.balance)} />
            </div>
          )}
          {wallet && (
            <span className="wallet-address" title={wallet.address}>
              {wallet.address.slice(0, 4)}…{wallet.address.slice(-4)}
            </span>
          )}
        </div>
      )}
      <UserMenu />
    </header>
  );
}
