import { NavLink } from "react-router-dom";
import { store } from "@/store";
import { useSession } from "@/store/react";
const icons: Record<string, string> = {
  "/": "M3 4h10M3 8h10M3 12h6",
  "/tickets": "M2 5h12v2a1.5 1.5 0 0 0 0 3v2H2v-2a1.5 1.5 0 0 0 0-3z",
  "/market": "M3 6h10l-1 7H4zM6 6V4.5a2 2 0 0 1 4 0V6",
  "/organizer": "M3 13V8M8 13V3M13 13V6",
  "/organizer/events/new": "M8 3v10M3 8h10",
  "/gate": "M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3M5 8h6",
  "/admin": "M2 3h12v8H2zM5 14h6",
};
const groups = [
  {
    role: "participant",
    label: "Մասնակից",
    links: [
      ["/", "Կատալոգ"],
      ["/tickets", "Իմ տոմսերը"],
      ["/market", "Երկրորդային շուկա"],
      ["/souvenirs", "Իմ հուշանվերները"],
    ],
  },
  {
    role: "organizer",
    label: "Կազմակերպիչ",
    links: [
      ["/organizer", "Վահանակ"],
      ["/organizer/events/new", "Նոր միջոցառում"],
    ],
  },
  { role: "controller", label: "Հսկիչ", links: [["/gate", "Սկաներ"]] },
  {
    role: "admin",
    label: "Platform Admin",
    links: [
      ["/admin", "CRM"],
      ["/admin/kyc", "KYC հայտեր"],
      ["/admin/users", "Մասնակիցներ"],
    ],
  },
] as const;
export default function Sidebar({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  const { data: user } = useSession();
  return (
    <aside className={"sidebar" + (open ? " open" : "")} aria-label="Նավիգացիա">
      <NavLink className="brand" to="/" onClick={close}>
        <svg className="mark" viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M3 7h22v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z"
            fill="var(--mark)"
          />
          <path
            d="M11 7v14"
            stroke="var(--ground)"
            strokeWidth="1.6"
            strokeDasharray="2 2"
          />
        </svg>
        <span>TicketChain</span>
      </NavLink>
      <button className="btn menu-toggle" onClick={close}>
        Փակել
      </button>
      <nav>
        {groups
          .filter(
            (g) => g.role === "participant" || user?.roles.includes(g.role),
          )
          .map((g) => (
            <div key={g.role}>
              <div className="group-label">{g.label}</div>
              {g.links.map(([to, label]) => (
                <NavLink
                  className="nav-item"
                  end
                  to={to}
                  key={to}
                  onClick={close}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path d={icons[to] || icons["/"]} />
                  </svg>
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
      </nav>
      <div className="bottom">
        <label className="theme-row">
          <span>Մուգ թեմա</span>
          <input
            type="checkbox"
            className="switch"
            defaultChecked={document.documentElement.dataset.theme === "dark"}
            onChange={(e) => {
              const theme = e.target.checked ? "dark" : "light";
              document.documentElement.dataset.theme = theme;
              localStorage.setItem("tc-theme", theme);
            }}
          />
        </label>
        <button
          className="nav-item reset"
          onClick={() => void store.resetDemo()}
        >
          Վերականգնել դեմո տվյալները
        </button>
      </div>
    </aside>
  );
}
