import { useState } from "react";
import { Link } from "react-router-dom";
import { store } from "@/store";
import { useQuery, useSession } from "@/store/react";
export default function UserMenu() {
  const { data: user } = useSession(),
    { data: mail } = useQuery(() => store.inbox()),
    [open, setOpen] = useState(false);
  if (!user)
    return (
      <Link className="btn primary" to="/login">
        Մուտք
      </Link>
    );
  return (
    <div className="user-menu">
      <button
        className="btn"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
      >
        {user.name} ▾
      </button>
      {open && (
        <div className="panel user-dropdown" id="user-menu">
          <Link
            className="nav-item"
            to="/profile"
            onClick={() => setOpen(false)}
          >
            Պրոֆիլ
          </Link>
          <Link className="nav-item" to="/inbox" onClick={() => setOpen(false)}>
            Նամակներ{" "}
            <span className="count">
              {mail?.filter((m) => !m.read).length || 0}
            </span>
          </Link>
          <button
            className="nav-item"
            onClick={() => {
              void store.signOut();
              setOpen(false);
            }}
          >
            Ելք
          </button>
        </div>
      )}
    </div>
  );
}
