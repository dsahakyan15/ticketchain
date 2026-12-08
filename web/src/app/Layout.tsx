import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Topbar from "./Topbar";
import Footer from "./Footer";
import { ToastViewport } from "@/shared/ui";

export default function Layout() {
  const { pathname, search, hash } = useLocation();
  const filters = new URLSearchParams(search);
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
  }, [pathname, hash]);
  useEffect(() => {
    if (!intro) return;
    function sync() {
      const scene = document.getElementById("ticket-tear");
      setPastIntro(!!scene && scene.getBoundingClientRect().bottom <= 82);
    }
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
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
