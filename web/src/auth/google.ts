import type { Profile } from "@/store/types";
export type { Profile } from "@/store/types";
/** T02 replaces the manual Google profile adapter with GIS. */
export async function signInGoogle(): Promise<Profile> {
  const email = window.prompt("Էլ․ հասցե"),
    name = window.prompt("Անուն Ազգանուն");
  if (!email || !name) throw new Error("Մուտքը չեղարկված է");
  return { email, name };
}
