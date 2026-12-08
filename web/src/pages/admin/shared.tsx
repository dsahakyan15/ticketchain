import { Button, Skeleton } from "@/components/ui";
import type { Role } from "@/store/types";
import "../workspaces.css";
import "./admin.css";
export const money = (n: number) =>
  new Intl.NumberFormat("hy-AM", { maximumFractionDigits: 0 }).format(n) + " ֏";
export const dateTime = (n: number) =>
  new Date(n).toLocaleString("hy-AM", { timeZone: "Asia/Yerevan" });
export const roleNames: Record<Role, string> = {
  participant: "Մասնակից",
  organizer: "Կազմակերպիչ",
  controller: "Հսկիչ",
  admin: "Ադմինիստրատոր",
};
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Գործողությունը չհաջողվեց";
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
