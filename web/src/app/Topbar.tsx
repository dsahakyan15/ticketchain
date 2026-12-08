import { NavLink, useLocation } from "react-router-dom";
import Brand from "@/components/Brand";
import UserMenu from "./UserMenu";
import type { User } from "@/store/types";

export function activeWallet(user: User) {
  const active = user.activeWallet as string | { address: string } | undefined;
  return (
    user.wallets.find(
      (w) =>
        w.address === (typeof active === "string" ? active : active?.address),
    ) ?? user.wallets[0]
  );
}
const audience = [
  ["/#all-events", "Միջոցառումներ"],
  ["/market", "Վերավաճառք"],
  ["/tickets", "Իմ տոմսերը"],
];
const organizer = [
  ["/organizer", "Իմ միջոցառումները"],
  ["/organizer/events/new", "Նոր միջոցառում"],
  ["/#all-events", "Աֆիշա"],
];
const administration = [
  ["/admin", "Եկամուտներ"],
  ["/admin/kyc", "Հայտեր"],
  ["/admin/users", "Օգտատերեր"],
];
export default function Topbar() {
  const { pathname } = useLocation();
  const links = pathname.startsWith("/admin")
    ? administration
    : pathname.startsWith("/organizer")
      ? organizer
      : pathname === "/gate"
        ? [
            ["/gate", "Մուտքի ստուգում"],
            ["/#all-events", "Միջոցառումներ"],
          ]
        : audience;
  return (
    <header className="studio-header">
      <Brand />
      <nav aria-label="Հիմնական նավիգացիա">
        {links.map(([to, text]) => (
          <NavLink
            end={to === "/admin" || to === "/organizer"}
            key={to}
            to={to}
          >
            {text}
          </NavLink>
        ))}
      </nav>
      <div className="studio-account">
        <UserMenu />
      </div>
    </header>
  );
}
