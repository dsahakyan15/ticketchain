import { beforeEach, expect, it } from "vitest";
import { createLocalStore } from "./index";
import type { RoleRequestForm, Store } from "../types";

let store: Store;
const person = { firstName: "Արամ", lastName: "Պետրոսյան", email: "aram@example.com", phone: "+374 91 123456" };
const organizer: RoleRequestForm = {
  ...person,
  role: "organizer",
  organization: "Aram Events",
  taxId: "12345678",
  activity: "Կամերային համերգներ",
};
const controller: RoleRequestForm = { ...person, role: "controller", city: "Երևան" };

beforeEach(() => {
  const data = new Map<string, string>();
  store = createLocalStore({
    storage: { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) },
    now: () => Date.parse("2026-11-29T12:00:00+04:00"),
  });
});

it("delivers an application to the admin inbox and grants the role only on approval", async () => {
  await store.signInAsDemo("aram");
  const request = await store.submitRoleRequest(organizer);
  expect((await store.getSession())!.roles).not.toContain("organizer");
  await expect(store.submitRoleRequest(organizer)).rejects.toMatchObject({ code: "ROLE_REQUEST_PENDING" });

  await store.signInAsDemo("admin");
  const mail = (await store.inbox()).find((m) => m.roleRequestId === request.id);
  expect(mail).toMatchObject({ read: false });
  expect((await store.listRoleRequests())[0]).toMatchObject({ organization: "Aram Events", userId: "aram" });
  await store.reviewRoleRequest(request.id, true);
  expect((await store.listUsers()).find((u) => u.id === "aram")!.roles).toContain("organizer");
  expect((await store.inbox()).find((m) => m.id === mail!.id)!.read).toBe(true);
  await expect(store.reviewRoleRequest(request.id, false)).rejects.toMatchObject({ code: "ROLE_REQUEST_REVIEWED" });

  await store.signInAsDemo("aram");
  expect((await store.getSession())!.roles).toContain("organizer");
  expect((await store.listKycApplications())[0]).toMatchObject({ status: "approved", taxId: "12345678" });
  expect((await store.inbox()).some((m) => m.subject.includes("հաստատվել"))).toBe(true);
});

it("leaves roles unchanged after a rejection and keeps applications private", async () => {
  await store.signInAsDemo("aram");
  const request = await store.submitRoleRequest(controller);
  await store.signInAsDemo("lilit");
  expect(await store.listRoleRequests()).toEqual([]);
  await expect(store.reviewRoleRequest(request.id, true)).rejects.toMatchObject({ code: "FORBIDDEN" });

  await store.signInAsDemo("admin");
  await store.reviewRoleRequest(request.id, false);
  await store.signInAsDemo("aram");
  expect((await store.getSession())!.roles).toEqual(["participant"]);
  expect((await store.listRoleRequests())[0].status).toBe("rejected");
  expect((await store.submitRoleRequest(controller)).status).toBe("pending");
});

it("requires each role's own fields", async () => {
  await store.signInAsDemo("aram");
  await expect(store.submitRoleRequest({ ...organizer, taxId: "12" })).rejects.toMatchObject({ code: "ROLE_REQUEST_INPUT" });
  await expect(store.submitRoleRequest({ ...controller, city: " " })).rejects.toMatchObject({ code: "ROLE_REQUEST_INPUT" });
  await expect(store.submitRoleRequest({ ...controller, lastName: "" })).rejects.toMatchObject({ code: "ROLE_REQUEST_INPUT" });
  await expect(store.submitRoleRequest({ ...controller, role: "admin" as never })).rejects.toMatchObject({ code: "ROLE_REQUEST_INPUT" });
});
