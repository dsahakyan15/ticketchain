import { useEffect, useId, useRef, useState } from "react";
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
        {value || label} <span aria-hidden="true">⌄</span>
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
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="m5 12 4 4L19 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              ) : null}
            </span>
          </Button>
        ))}
      </div>
    </>
  );
}
