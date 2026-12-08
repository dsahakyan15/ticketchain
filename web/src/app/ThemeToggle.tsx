import { useEffect, useState } from "react";
import { Button } from "@/components/ui";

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

  return (
    <Button
      className={className}
      variant="ghost"
      aria-pressed={dark}
      onClick={() => {
        const theme = dark ? "light" : "dark";
        root.dataset.theme = theme;
        localStorage.setItem("tc-theme", theme);
      }}
    >
      Մուգ թեմա
    </Button>
  );
}
