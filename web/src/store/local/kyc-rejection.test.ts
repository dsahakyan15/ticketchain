import { expect, it } from "vitest";
import { createLocalStore } from "./index";
it("notifies the applicant of a KYC rejection with its reason and keeps organizer access closed", async () => {
  const values = new Map<string, string>();
  const store = createLocalStore({
    storage: {
      getItem: (k) => values.get(k) ?? null,
      setItem: (k, v) => {
        values.set(k, v);
      },
    },
  });
  await store.signInAsDemo("aram");
  const application = await store.submitKyc({
    organization: "Արամ ՍՊԸ",
    taxId: "12345678",
  });
  await store.signInAsDemo("admin");
  await store.reviewKyc(application.id, false, " Փաստաթուղթը բացակայում է ");
  await store.signInAsDemo("aram");
  expect((await store.getSession())!.roles).not.toContain("organizer");
  expect(
    (await store.listKycApplications()).find((k) => k.id === application.id),
  ).toMatchObject({ status: "rejected" });
  expect(
    (await store.inbox()).some(
      (m) =>
        m.subject.includes("մերժվել է") &&
        m.subject.includes("Փաստաթուղթը բացակայում է"),
    ),
  ).toBe(true);
});
