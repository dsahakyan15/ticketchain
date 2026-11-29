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
  if (loading) return <p>Բեռնվում է…</p>;
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role && !user.roles.includes(role)) return <h1>Մուտքն արգելված է</h1>;
  return children;
}
