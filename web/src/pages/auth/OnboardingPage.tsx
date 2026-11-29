import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useSession } from "@/store/react";
import {
  Button,
  Field,
  Input,
  PageHeader,
  Skeleton,
  StickyActionBar,
  useToast,
} from "@/components/ui";
import { clearDestination, destination } from "@/auth/flow";
import "./auth.css";
export default function OnboardingPage() {
  const { data: user, loading, error: sessionError } = useSession(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const navigate = useNavigate(),
    toast = useToast();
  if (loading)
    return (
      <div role="status" aria-label="Բեռնվում է">
        <Skeleton height={240} />
      </div>
    );
  if (sessionError) return <p role="alert">{sessionError.message}</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.needsOnboarding) return <Navigate to={destination(user)} replace />;
  return (
    <div className="auth-page auth-narrow">
      <PageHeader
        title="Ձեր տվյալները"
        description="Տոմսերի նամակները կուղարկենք այս հասցեին։"
      />
      <form
        id="onboarding"
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setError("");
          try {
            const u = await store.completeProfile({
              name: String(f.get("name")).trim(),
              email: String(f.get("email")).trim(),
            });
            const to = destination(u);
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
            defaultValue={user.email}
            required
          />
        </Field>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
      </form>
      <StickyActionBar>
        <Button
          variant="primary"
          type="submit"
          form="onboarding"
          loading={busy}
        >
          Շարունակել
        </Button>
      </StickyActionBar>
    </div>
  );
}
