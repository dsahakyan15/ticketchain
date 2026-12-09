import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui";

/** One borderless button: the moon switches to dark, the sun back to light. */
export default function ThemeToggle({ className }: { className?: string }) {
  const root = document.documentElement;
  const [dark, setDark] = useState(root.dataset.theme === "dark");

  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDark(root.dataset.theme === "dark"),
    );
    observer.observe(root, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [root]);

  const label = dark ? "Միացնել լուսավոր թեման" : "Միացնել մուգ թեման";
  const Icon = dark ? Sun : Moon;
  return (
    <IconButton
      variant="ghost"
      className={["theme-button", className].filter(Boolean).join(" ")}
      aria-label={label}
      title={label}
      onClick={() => {
        const theme = dark ? "light" : "dark";
        root.dataset.theme = theme;
        try {
          localStorage.setItem("tc-theme", theme);
        } catch {
          /* The choice still applies to this page. */
        }
      }}
    >
      <Icon size={20} aria-hidden="true" />
    </IconButton>
  );
}
