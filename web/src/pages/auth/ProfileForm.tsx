import { useEffect, useState } from "react";
import { Button, Field, Input, useToast } from "@/shared/ui";
import type { User } from "@/store/types";
import { isHosted } from "@/store/shared";
import { completeVerifiedProfile, requestEmailChallenge } from "@/features/auth/model/sharedIdentity";

interface ProfileFormProps {
  user: User;
  onboarding?: boolean;
  onSaved?: (user: User) => void;
}

export default function ProfileForm({ user, onboarding = false, onSaved }: ProfileFormProps) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hosted, setHosted] = useState<boolean>();
  const [email, setEmail] = useState<string>();
  const [emailChallenge, setEmailChallenge] = useState<{ id: string; email: string }>();
  const [code, setCode] = useState("");
  useEffect(() => {
    let active = true;
    void isHosted().then(
      (remote) => { if (active) setHosted(remote); },
      () => { if (active) setError("Հաստատումը հասանելի չէ։ Կրկին փորձեք։"); },
    );
    return () => { active = false; };
  }, []);
  const currentEmail = (email ?? user.email).trim().toLowerCase();
  const needsCode = hosted === true && (!user.emailVerified || currentEmail !== user.email.toLowerCase());
  const submitLabel = needsCode
    ? emailChallenge ? "Հաստատել" : "Ուղարկել հաստատման կոդը"
    : onboarding ? "Շարունակել" : "Պահպանել";

  return (
    <form
      id={onboarding ? "onboarding" : "profile-details"}
      className="auth-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || hosted === undefined) return;
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          const profile = {
            name: String(f.get("name")).trim(),
            email: currentEmail,
          };
          if (needsCode && (!emailChallenge || emailChallenge.email !== currentEmail)) {
            const challenge = await requestEmailChallenge(currentEmail);
            setEmailChallenge({ id: challenge.challengeId, email: currentEmail });
            setCode("");
            toast({ message: "Հաստատման կոդն ուղարկվել է։", tone: "positive" });
            return;
          }
          const u = await completeVerifiedProfile(profile, emailChallenge && {
            challengeId: emailChallenge.id,
            code,
          });

          setEmail(u.email);
          setEmailChallenge(undefined);
          setCode("");
          toast({ message: "Տվյալները պահպանված են։", tone: "positive" });
          onSaved?.(u);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Փորձեք կրկին");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Անուն Ազգանուն">
        <Input
          name="name"
          autoComplete="name"
          defaultValue={user.name}
          disabled={busy}
          required
          pattern=".*\S.*"
          maxLength={140}
          autoFocus={onboarding}
        />
      </Field>
      <Field label="Էլ․ հասցե">
        <Input
          name="email"
          type="email"
          autoComplete="email"
          value={email ?? user.email}
          disabled={busy}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailChallenge(undefined);
            setCode("");
            setError("");
          }}
          required
        />
      </Field>
      {needsCode && emailChallenge && (
        <>
          <Field label="Հաստատման կոդ" hint={"6 նիշանոց կոդն ուղարկվել է " + emailChallenge.email}>
            <Input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              disabled={busy}
              onChange={(event) => setCode(event.target.value)}
              required
            />
          </Field>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const challenge = await requestEmailChallenge(currentEmail);
                setEmailChallenge({ id: challenge.challengeId, email: currentEmail });
                setCode("");
                toast({ message: "Նոր հաստատման կոդն ուղարկվել է։", tone: "positive" });
              } catch (failure) {
                setError(failure instanceof Error ? failure.message : "Փորձեք կրկին");
              } finally {
                setBusy(false);
              }
            }}
          >
            Կրկին ուղարկել կոդը
          </Button>
        </>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      <Button variant="primary" type="submit" loading={busy} disabled={hosted === undefined}>
        {submitLabel}
      </Button>
    </form>
  );
}
