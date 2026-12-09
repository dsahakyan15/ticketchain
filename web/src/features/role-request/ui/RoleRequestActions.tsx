import { useState } from "react";
import type { RequestableRole, RoleRequest, User } from "@/store/types";
import { Button } from "@/shared/ui";
import RoleRequestDialog from "./RoleRequestDialog";

const labels: Record<RequestableRole, string> = {
  organizer: "Դառնալ կազմակերպիչ",
  controller: "Դառնալ հսկիչ",
};

/** Apply buttons for a regular user; a pending application disables its button. */
export default function RoleRequestActions({
  user,
  requests,
}: {
  user: User;
  requests: RoleRequest[];
}) {
  const [open, setOpen] = useState<RequestableRole>();
  if (user.roles.includes("admin")) return null;
  const roles = (["organizer", "controller"] as const).filter(
    (role) => !user.roles.includes(role),
  );
  if (!roles.length) return null;
  return (
    <div className="role-request-actions">
      {roles.map((role) => {
        const pending = requests.some(
          (r) => r.role === role && r.status === "pending" && r.userId === user.id,
        );
        return (
          <Button
            key={role}
            variant="secondary"
            disabled={pending}
            aria-describedby={pending ? `role-pending-${role}` : undefined}
            onClick={() => setOpen(role)}
          >
            {labels[role]}
            {pending && (
              <span id={`role-pending-${role}`} className="role-request-pending">
                {" "}· հայտը դիտարկվում է
              </span>
            )}
          </Button>
        );
      })}
      {open && (
        <RoleRequestDialog role={open} user={user} onClose={() => setOpen(undefined)} />
      )}
    </div>
  );
}
