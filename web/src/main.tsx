import React from "react";
import ReactDOM from "react-dom/client";
import Router from "./app/router";
import "./styles/app.css";
import "./styles/style.css";
import "./styles/foundation.css";
import "./styles/reel.css";
import "./styles/cinema.css";
import "./styles/studio.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>,
);
