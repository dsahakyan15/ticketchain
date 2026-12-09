import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { clearDestination, destination } from "@/features/auth/model/flow";
import { PageHeader, Skeleton } from "@/shared/ui";
import { useSession } from "@/store/react";
import ProfileForm from "./ProfileForm";
import "@/shared/styles/workspaces.css";
import "./auth.css";

export default function OnboardingPage() {
  const { data: user, loading, error } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) return <div role="status" aria-label="Բեռնվում է"><Skeleton height={240} /></div>;
  if (error) return <p role="alert">{error.message}</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.needsOnboarding) return <Navigate to={destination(user, location.state?.from)} replace />;

  return (
    <div className="auth-page auth-narrow auth-access auth-onboarding">
      <PageHeader
        title="Ձեր տվյալները"
        description="Տոմսերի նամակները կուղարկենք այս հասցեին։"
      />
      <ProfileForm user={user} onboarding onSaved={(updated) => {
        const next = destination(updated, location.state?.from);
        clearDestination();
        navigate(next, { replace: true });
      }} />
    </div>
  );
}
