import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import UiShowcase from "@/pages/ui-showcase/UiShowcase";
import OnboardingPlaceholder from "@/pages/auth/OnboardingPage";
import { ToastProvider } from "@/shared/ui";
import Layout from "./Layout";
import RequireRole from "./RequireRole";
import SystemPage from "@/pages/system/SystemPage";
import AuthLoginPage from "@/pages/auth/LoginPage";
import AuthProfilePage from "@/pages/auth/ProfilePage";
import AuthInboxPage from "@/pages/auth/InboxPage";
import CatalogCatalogPage from "@/pages/catalog/CatalogPage";
import CatalogEventPage from "@/pages/catalog/EventPage";
import CatalogCheckoutPage from "@/pages/catalog/CheckoutPage";
import TicketsTicketsPage from "@/pages/tickets/TicketsPage";
import TicketsTicketPage from "@/pages/tickets/TicketPage";
import TicketsEmailTicketPage from "@/pages/tickets/EmailTicketPage";
import TicketTransferPage from "@/pages/tickets/TransferPage";
import TicketTransferInvitePage from "@/pages/tickets/TransferInvitePage";
import TicketsSouvenirsPage from "@/pages/tickets/SouvenirsPage";
import MarketMarketPage from "@/pages/market/MarketPage";
import OrganizerDashboardPage from "@/pages/organizer/DashboardPage";
import OrganizerNewEventPage from "@/pages/organizer/NewEventPage";
import OrganizerEventPage from "@/pages/organizer/EventPage";
import AdminDashboardPage from "@/pages/admin/DashboardPage";
import AdminKycPage from "@/pages/admin/KycPage";
import AdminUsersPage from "@/pages/admin/UsersPage";
const GateGatePage = lazy(() => import("@/pages/gate/GatePage"));

export default function Router() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {import.meta.env.DEV && (
              <Route path="/dev/ui" element={<UiShowcase />} />
            )}
            <Route
              path="/onboarding"
              element={
                <RequireRole>
                  <OnboardingPlaceholder />
                </RequireRole>
              }
            />
            <Route path="/login" element={<AuthLoginPage />} />
            <Route
              path="/profile"
              element={
                <RequireRole role="participant">
                  <AuthProfilePage />
                </RequireRole>
              }
            />
            <Route
              path="/inbox"
              element={
                <RequireRole role="participant">
                  <AuthInboxPage />
                </RequireRole>
              }
            />
            <Route path="/" element={<CatalogCatalogPage />} />
            <Route path="/events/:id" element={<CatalogEventPage />} />
            <Route
              path="/checkout/:holdId"
              element={
                <RequireRole role="participant">
                  <CatalogCheckoutPage />
                </RequireRole>
              }
            />
            <Route
              path="/tickets"
              element={
                <RequireRole role="participant">
                  <TicketsTicketsPage />
                </RequireRole>
              }
            />
            <Route
              path="/tickets/:id"
              element={
                <RequireRole role="participant">
                  <TicketsTicketPage />
                </RequireRole>
              }
            />
            <Route
              path="/tickets/:id/transfer"
              element={
                <RequireRole role="participant">
                  <TicketTransferInvitePage />
                </RequireRole>
              }
            />
            <Route
              path="/transfer/:id"
              element={
                <RequireRole role="participant">
                  <TicketTransferPage />
                </RequireRole>
              }
            />
            <Route path="/t/:token" element={<TicketsEmailTicketPage />} />
            <Route
              path="/souvenirs"
              element={
                <RequireRole role="participant">
                  <TicketsSouvenirsPage />
                </RequireRole>
              }
            />
            <Route path="/market" element={<MarketMarketPage />} />
            <Route
              path="/organizer"
              element={
                <RequireRole role="organizer">
                  <OrganizerDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/organizer/events/new"
              element={
                <RequireRole role="organizer">
                  <OrganizerNewEventPage />
                </RequireRole>
              }
            />
            <Route
              path="/organizer/events/:id"
              element={
                <RequireRole role="organizer">
                  <OrganizerEventPage />
                </RequireRole>
              }
            />
            <Route
              path="/gate"
              element={
                <RequireRole role="controller">
                  <Suspense fallback={<div role="status">Բեռնվում է…</div>}>
                    <GateGatePage />
                  </Suspense>
                </RequireRole>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireRole role="admin">
                  <AdminDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/kyc"
              element={
                <RequireRole role="admin">
                  <AdminKycPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireRole role="admin">
                  <AdminUsersPage />
                </RequireRole>
              }
            />
            <Route path="*" element={<SystemPage status={404} />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
