import { NavLink, useLocation } from "react-router-dom";
import type { Role } from "@/store/types";
import "./admin.css";
export const money = (n: number) =>
  new Intl.NumberFormat("hy-AM", { maximumFractionDigits: 2 }).format(n) + " ֏";
export const dateTime = (n: number) => new Date(n).toLocaleString("hy-AM");
export const roleNames: Record<Role, string> = {
  participant: "Մասնակից",
  organizer: "Կազմակերպիչ",
  controller: "Հսկիչ",
  admin: "Platform Admin",
};
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը չհաջողվեց";
export function AdminNav() {
  const { pathname } = useLocation();
  return (
    <nav className="tabs" aria-label="Հարթակի կառավարում">
      <NavLink to="/admin" end aria-selected={pathname === "/admin"}>
        Եկամուտներ
      </NavLink>
      <NavLink to="/admin/kyc" aria-selected={pathname === "/admin/kyc"}>
        KYC հայտեր
      </NavLink>
      <NavLink to="/admin/users" aria-selected={pathname === "/admin/users"}>
        Մասնակիցներ
      </NavLink>
    </nav>
  );
}
export function QueryState({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error?: Error;
  retry: () => unknown;
}) {
  if (error)
    return (
      <div role="alert">
        <p>{error.message}</p>
        <button className="btn" onClick={retry}>
          Կրկին փորձել
        </button>
      </div>
    );
  return loading ? <p role="status">Բեռնվում է…</p> : null;
}
