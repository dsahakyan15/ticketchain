import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useSession } from "@/store/react";
import {
  Button,
  Field,
  Input,
  PageHeader,
  Skeleton,
  useToast,
} from "@/components/ui";
import { clearDestination, destination } from "@/auth/flow";
import { completeVerifiedProfile, requestEmailChallenge } from "@/auth/sharedIdentity";
import { isHosted } from "@/store/shared";
import "../workspaces.css";
import "./auth.css";
export default function OnboardingPage() {
  const { data: user, loading, error: sessionError } = useSession(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const navigate = useNavigate(),
    location = useLocation(),
    toast = useToast();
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
  if (loading)
    return (
      <div role="status" aria-label="Բեռնվում է">
        <Skeleton height={240} />
      </div>
    );
  if (sessionError) return <p role="alert">{sessionError.message}</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.needsOnboarding)
    return <Navigate to={destination(user, location.state?.from)} replace />;
  const currentEmail = (email ?? user.email).trim().toLowerCase();
  const needsCode = hosted === true && (!user.emailVerified || currentEmail !== user.email.toLowerCase());

  return (
    <div className="auth-page auth-narrow auth-access auth-onboarding">
      <PageHeader
        title="Ձեր տվյալները"
        description="Տոմսերի նամակները կուղարկենք այս հասցեին։"
      />
      <form
        id="onboarding"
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
            const to = destination(u, location.state?.from);
            clearDestination();
            toast({ message: "Տվյալները պահպանված են։", tone: "positive" });
            navigate(to, { replace: true });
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
            autoFocus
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
          {needsCode ? emailChallenge ? "Հաստատել և շարունակել" : "Ուղարկել հաստատման կոդը" : "Շարունակել"}
        </Button>
      </form>
    </div>
  );
}
