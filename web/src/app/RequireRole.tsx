import { Button, Skeleton } from "@/shared/ui";
import SystemPage from "@/pages/system/SystemPage";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import type { Role } from "@/store/types";
import { useSession } from "@/store/react";
export default function RequireRole({
  role,
  children,
}: {
  role?: Role;
  children: ReactNode;
}) {
  const { data: user, loading, error, refresh } = useSession(),
    location = useLocation();
  const from = location.pathname + location.search + location.hash;
  if (loading)
    return (
      <div role="status" aria-label="Բեռնվում է">
        <Skeleton height={32} />
        <Skeleton height={120} />
      </div>
    );
  if (error) return (
    <section role="alert">
      <p>{error.message}</p>
      <Button onClick={refresh}>Կրկին փորձել</Button>
    </section>
  );
  if (!user)
    return <Navigate to="/login" state={{ from }} replace />;
  if (
    (user as typeof user & { needsOnboarding?: boolean }).needsOnboarding &&
    location.pathname !== "/onboarding"
  )
    return (
      <Navigate to="/onboarding" state={{ from }} replace />
    );
  if (role && !user.roles.includes(role))
    return (
      <SystemPage
        status={403}
        applicantId={role === "organizer" ? user.id : undefined}
      />
    );
  return children;
}
