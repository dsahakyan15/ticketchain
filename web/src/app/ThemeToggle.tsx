import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui";

type Theme = "light" | "dark";
const choices = [
  { theme: "light", label: "Լուսավոր թեմա", Icon: Sun },
  { theme: "dark", label: "Մուգ թեմա", Icon: Moon },
] as const;

/** Sun and moon buttons; the pressed one is the current theme. */
export default function ThemeToggle({
  className,
  caption,
}: {
  className?: string;
  /** Visible heading for menu rows; the footer shows icons only. */
  caption?: string;
}) {
  const root = document.documentElement;
  const [current, setCurrent] = useState<Theme>(
    root.dataset.theme === "dark" ? "dark" : "light",
  );

  useEffect(() => {
    const observer = new MutationObserver(() =>
      setCurrent(root.dataset.theme === "dark" ? "dark" : "light"),
    );
    observer.observe(root, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [root]);

  return (
    <div
      role="group"
      aria-label="Թեմայի ընտրություն"
      className={["theme-switch", className].filter(Boolean).join(" ")}
    >
      {caption && (
        <span className="theme-switch-caption" aria-hidden="true">
          {caption}
        </span>
      )}
      <span className="theme-switch-buttons">
        {choices.map(({ theme, label, Icon }) => (
          <IconButton
            key={theme}
            variant="ghost"
            className="theme-switch-button"
            aria-label={label}
            title={label}
            aria-pressed={current === theme}
            onClick={() => {
              root.dataset.theme = theme;
              try {
                localStorage.setItem("tc-theme", theme);
              } catch {
                /* The choice still applies to this page. */
              }
            }}
          >
            <Icon size={18} aria-hidden="true" />
          </IconButton>
        ))}
      </span>
    </div>
  );
}
