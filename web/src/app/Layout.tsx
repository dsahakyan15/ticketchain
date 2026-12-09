import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Topbar from "./Topbar";
import Footer from "./Footer";
import { ToastViewport } from "@/shared/ui";

export default function Layout() {
  const { pathname, search, hash } = useLocation();
  const filters = new URLSearchParams(search);
  const profileSection = pathname === "/profile" ? filters.get("section") : null;
  const intro =
    pathname === "/" &&
    !["q", "city", "type", "period", "status"].some((key) => filters.has(key));
  const bare = pathname.startsWith("/t/");
  const [pastIntro, setPastIntro] = useState(false);
  useEffect(() => {
    if (hash) {
      const frame = requestAnimationFrame(() =>
        document.getElementById(hash.slice(1))?.scrollIntoView(),
      );
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, profileSection]);
  useEffect(() => {
    if (!intro) return;
    let revealAt = 0;
    function sync() {
      const scene = document.getElementById("ticket-tear");
      setPastIntro(!!scene && scene.getBoundingClientRect().bottom <= revealAt);
    }
    function measure() {
      const padding = getComputedStyle(document.documentElement).scrollPaddingTop;
      revealAt = Math.ceil(parseFloat(padding) || 0) + 1;
      sync();
    }
    measure();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", measure);
    };
  }, [intro]);
  return (
    <div
      className={`studio-shell${intro ? " studio-home" : ""}${bare ? " studio-bare" : ""}`}
    >
      {!bare && (
        <div
          className={`studio-mast${intro && !pastIntro ? " studio-mast-hidden" : ""}`}
        >
          <Topbar />
          <ToastViewport />
        </div>
      )}
      {bare && <ToastViewport />}
      <main
        className={pathname === "/" ? "studio-catalog-canvas" : "studio-page"}
        id="view"
        tabIndex={-1}
      >
        <Outlet />
      </main>
      {!bare && <Footer />}
    </div>
  );
}
