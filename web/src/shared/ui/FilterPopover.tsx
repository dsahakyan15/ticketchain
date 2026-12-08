import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "./index";
import "./r09-controls.css";

export function FilterPopover({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    const sync = () => setExpanded(node.matches(":popover-open"));
    node.addEventListener("toggle", sync);
    return () => node.removeEventListener("toggle", sync);
  }, []);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  return (
    <>
      <Button
        aria-controls={id}
        aria-haspopup="true"
        aria-expanded={expanded}
        aria-label={`${label}՝ ${value || "Բոլորը"}`}
        className="r09-filter-trigger"
        data-active={!!value}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          panel.current?.togglePopover();
          setPosition({
            top: rect.bottom + 8,
            left: Math.max(16, Math.min(rect.left, window.innerWidth - 256)),
          });
        }}
      >
        {value || label} <ChevronDown size={16} aria-hidden="true" />
      </Button>
      <div
        id={id}
        ref={panel}
        {...{ popover: "auto" }}
        className="r09-filter-popover"
        style={position}
      >
        {["", ...options].map((option) => (
          <Button
            key={option}
            variant="ghost"
            aria-pressed={value === option}
            onClick={() => {
              onChange(option);
              panel.current?.hidePopover();
            }}
          >
            {option || "Բոլորը"}
            <span aria-hidden="true">
              {value === option ? (
                <Check size={16} aria-hidden="true" />
              ) : null}
            </span>
          </Button>
        ))}
      </div>
    </>
  );
}
