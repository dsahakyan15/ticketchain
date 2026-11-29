import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
export default function Layout() {
  const [open, setOpen] = useState(false);
  const bare = useLocation().pathname.startsWith("/t/");
  return (
    <div className={bare ? "app bare" : "app"}>
      <Sidebar open={open} close={() => setOpen(false)} />
      <div className="main">
        <Topbar toggle={() => setOpen(!open)} />
        <main className="canvas" id="view" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
