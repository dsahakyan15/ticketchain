import { useState, type FormEvent } from "react";
import { store } from "@/store";
import { useQuery } from "@/store/react";
import type { RequestableRole, RoleRequestForm, User } from "@/store/types";
import { Button, Dialog, Field, Input, useToast } from "@/shared/ui";
import { requestRoleNames } from "../model/roles";

const titles: Record<RequestableRole, string> = {
  organizer: "Հայտ՝ կազմակերպիչ դառնալու համար",
  controller: "Հայտ՝ հսկիչ դառնալու համար",
};

/** Name, surname and email are shared; each role adds what its profile needs. */
export default function RoleRequestDialog({
  role,
  user,
  onClose,
}: {
  role: RequestableRole;
  user: User;
  onClose: () => void;
}) {
  const events = useQuery(() => store.listEvents(), []);
  const cities = [...new Set((events.data ?? []).map((e) => e.city))];
  const [first, ...rest] = user.name.trim().split(/\s+/);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const toast = useToast();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const value = (name: string) => String(f.get(name) ?? "").trim();
    const form: RoleRequestForm = {
      role,
      firstName: value("firstName"),
      lastName: value("lastName"),
      email: value("email"),
      phone: value("phone"),
      ...(role === "organizer"
        ? {
            organization: value("organization"),
            taxId: value("taxId"),
            activity: value("activity"),
          }
        : { city: value("city"), experience: value("experience") || undefined }),
    };
    setBusy(true);
    setError("");
    try {
      await store.submitRoleRequest(form);
      toast({
        message: `${requestRoleNames[role]} դերի հայտն ուղարկված է ադմինիստրատորին։`,
        tone: "positive",
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Հայտը չուղարկվեց․ փորձեք կրկին։");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open title={titles[role]} onClose={() => !busy && onClose()}>
      <form className="auth-form role-request-form" onSubmit={submit}>
        <div className="role-request-pair">
          <Field label="Անուն">
            <Input name="firstName" autoComplete="given-name" defaultValue={first ?? ""} required pattern=".*\S.*" maxLength={80} data-autofocus />
          </Field>
          <Field label="Ազգանուն">
            <Input name="lastName" autoComplete="family-name" defaultValue={rest.join(" ")} required pattern=".*\S.*" maxLength={80} />
          </Field>
        </div>
        <Field label="Էլ․ հասցե">
          <Input name="email" type="email" autoComplete="email" defaultValue={user.email} required maxLength={254} />
        </Field>
        <Field label="Հեռախոս" hint="Օրինակ՝ +374 91 123456">
          <Input name="phone" type="tel" autoComplete="tel" required pattern="\+?[\d\s\(\)\-]{7,20}" />
        </Field>
        {role === "organizer" ? (
          <>
            <Field label="Կազմակերպության անվանում">
              <Input name="organization" required pattern=".*\S.*" maxLength={180} />
            </Field>
            <Field label="ՀՎՀՀ" hint="8 թվանշան">
              <Input name="taxId" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} required />
            </Field>
            <Field label="Ինչ միջոցառումներ եք կազմակերպում">
              <Input name="activity" required pattern=".*\S.*" maxLength={3000} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Քաղաք" hint="Որտեղ կարող եք ստուգել տոմսերը մուտքի մոտ">
              <Input name="city" list="role-request-cities" required pattern=".*\S.*" maxLength={100} />
            </Field>
            <datalist id="role-request-cities">
              {cities.map((city) => <option key={city} value={city} />)}
            </datalist>
            <Field label="Փորձ" hint="Ոչ պարտադիր">
              <Input name="experience" maxLength={3000} />
            </Field>
          </>
        )}
        {error && <p role="alert" className="auth-error">{error}</p>}
        <Button variant="primary" type="submit" loading={busy}>
          Ուղարկել հայտը
        </Button>
      </form>
    </Dialog>
  );
}
