import { createStudioStore } from "./shared";

export const store = createStudioStore(async () =>
  (await import("./local")).createLocalStore({
    storage: window.localStorage,
    sessionStorage: window.sessionStorage,
    eventTarget: window,
    initialState: import.meta.env.MODE === "demo"
      ? (await import("./demo")).presentationSeed
      : undefined,
    adminEmails: (import.meta.env.VITE_ADMIN_EMAILS || "")
      .split(",")
      .filter(Boolean),
  }),
);
if (import.meta.hot) import.meta.hot.dispose(() => store.dispose());
export type * from "./types";
export { StoreError } from "./types";
