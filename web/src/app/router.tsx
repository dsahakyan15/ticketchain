import { BrowserRouter, Route, Routes } from "react-router-dom";
import UiShowcase from "./UiShowcase";
import OnboardingPlaceholder from "@/pages/auth/OnboardingPage";
import { ToastProvider } from "@/components/ui";
import Layout from "./Layout";
import RequireRole from "./RequireRole";
import AuthLoginPage from "@/pages/auth/LoginPage";
import AuthProfilePage from "@/pages/auth/ProfilePage";
import AuthInboxPage from "@/pages/auth/InboxPage";
import CatalogCatalogPage from "@/pages/catalog/CatalogPage";
import CatalogEventPage from "@/pages/catalog/EventPage";
import CatalogCheckoutPage from "@/pages/catalog/CheckoutPage";
import TicketsTicketsPage from "@/pages/tickets/TicketsPage";
import TicketsTicketPage from "@/pages/tickets/TicketPage";
import TicketsEmailTicketPage from "@/pages/tickets/EmailTicketPage";
import TicketsSouvenirsPage from "@/pages/tickets/SouvenirsPage";
import MarketMarketPage from "@/pages/market/MarketPage";
import OrganizerDashboardPage from "@/pages/organizer/DashboardPage";
import OrganizerNewEventPage from "@/pages/organizer/NewEventPage";
import OrganizerEventPage from "@/pages/organizer/EventPage";
import GateGatePage from "@/pages/gate/GatePage";
import AdminDashboardPage from "@/pages/admin/DashboardPage";
import AdminKycPage from "@/pages/admin/KycPage";
import AdminUsersPage from "@/pages/admin/UsersPage";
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
                  <GateGatePage />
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
            <Route path="*" element={<h1>Էջը չի գտնվել</h1>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
