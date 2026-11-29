import { NavLink } from "react-router-dom";
import { Button, Badge, Skeleton } from "@/components/ui";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { Role } from "@/store/types";
import "./admin.css";
export const money = (n: number) =>
  new Intl.NumberFormat("hy-AM", { maximumFractionDigits: 0 }).format(n) + " ֏";
export const dateTime = (n: number) =>
  new Date(n).toLocaleString("hy-AM", { timeZone: "Asia/Yerevan" });
export const roleNames: Record<Role, string> = {
  participant: "Մասնակից",
  organizer: "Կազմակերպիչ",
  controller: "Հսկիչ",
  admin: "Platform Admin",
};
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը չհաջողվեց";
export function AdminNav() {
  const { data } = useQuery(() => store.listKycApplications());
  const count = data?.filter((k) => k.status === "pending").length;
  return (
    <nav className="r08-nav" aria-label="Հարթակի կառավարում">
      <NavLink to="/admin" end>
        Եկամուտներ
      </NavLink>
      <NavLink to="/admin/kyc">
        KYC հայտեր {count ? <Badge tone="warning">{count}</Badge> : null}
      </NavLink>
      <NavLink to="/admin/users">Օգտատերեր</NavLink>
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
      <div role="alert" className="r08-error">
        <p>{error.message}</p>
        <Button onClick={retry}>Կրկին փորձել</Button>
      </div>
    );
  return loading ? (
    <div
      className="r08-loading"
      role="status"
      aria-label="Տվյալները բեռնվում են"
    >
      <Skeleton height={32} width="55%" />
      <Skeleton height={100} />
      <Skeleton height={100} />
    </div>
  ) : null;
}
