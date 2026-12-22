import { NavLink, useLocation } from "react-router-dom";
import Brand from "@/components/Brand";
import UserMenu from "./UserMenu";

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
  ["/admin/applications", "Հայտեր"],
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
