import React from "react";
import ReactDOM from "react-dom/client";
import Router from "./app/router";
import "./app/styles/app.css";
import "./app/styles/style.css";
import "./app/styles/foundation.css";
import "./app/styles/reel.css";
import "./app/styles/cinema.css";
import "./app/styles/studio.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>,
);
