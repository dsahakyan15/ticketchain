import { Skeleton } from "@/components/ui";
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
  const { data: user, loading } = useSession(),
    location = useLocation();
  if (loading)
    return (
      <div role="status" aria-label="Բեռնվում է">
        <Skeleton height={32} />
        <Skeleton height={120} />
      </div>
    );
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (
    (user as typeof user & { needsOnboarding?: boolean }).needsOnboarding &&
    location.pathname !== "/onboarding"
  )
    return <Navigate to="/onboarding" replace />;
  if (role && !user.roles.includes(role)) return <h1>Մուտքն արգելված է</h1>;
  return children;
}
