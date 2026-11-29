import React from "react";
import ReactDOM from "react-dom/client";
import Router from "./app/router";
import "./styles/app.css";
import "./styles/style.css";
import "./styles/foundation.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>,
);
