import { useId } from "react";
import { Button } from "./index";
import "./r09-controls.css";

export function RoleSwitch({
  label,
  name,
  checked,
  disabled,
  reason,
  onChange,
}: {
  label: string;
  name: string;
  checked: boolean;
  disabled?: boolean;
  reason?: string;
  onChange: () => void;
}) {
  const id = useId();
  return (
    <div
      className="r09-role-control"
      tabIndex={reason ? 0 : undefined}
      aria-label={reason ? `${name} · ${reason}` : undefined}
    >
      <Button
        variant="ghost"
        className="r09-role-switch"
        role="switch"
        aria-checked={checked}
        aria-label={name}
        aria-describedby={reason ? id : undefined}
        disabled={disabled || !!reason}
        onClick={onChange}
      >
        <span>{label}</span>
        <span className="r09-switch-track" aria-hidden="true">
          <span />
        </span>
      </Button>
      {reason && (
        <span id={id} role="tooltip" className="r09-role-tooltip">
          {reason}
        </span>
      )}
    </div>
  );
}
