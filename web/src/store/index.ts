import { createLocalStore } from "./local";
export const store = createLocalStore({
  storage: window.localStorage,
  sessionStorage: window.sessionStorage,
  eventTarget: window,
  adminEmails: (import.meta.env.VITE_ADMIN_EMAILS || "")
    .split(",")
    .filter(Boolean),
});
export type * from "./types";
export { StoreError } from "./types";
