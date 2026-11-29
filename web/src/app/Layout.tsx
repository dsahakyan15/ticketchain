import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
export default function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const bare = location.pathname.startsWith("/t/");
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const desktop = matchMedia("(min-width: 861px)");
    const close = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const nav = document.getElementById("shell-navigation");
    nav?.querySelector<HTMLElement>("a")?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab") return;
      const nodes = nav?.querySelectorAll<HTMLElement>("a, button, input");
      if (!nodes?.length) return;
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    content.current?.setAttribute("inert", "");
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", keydown);
    return () => {
      content.current?.removeAttribute("inert");
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", keydown);
      previous?.focus();
    };
  }, [open]);
  return (
    <div className={bare ? "app bare" : "app"}>
      {!bare && <Sidebar open={open} close={() => setOpen(false)} />}
      <div className="main" ref={content}>
        {!bare && <Topbar menuOpen={open} toggle={() => setOpen(!open)} />}
        <main className="canvas" id="view" tabIndex={-1}>
          <div key={location.pathname} className="ui-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
