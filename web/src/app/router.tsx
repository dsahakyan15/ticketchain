import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import UiShowcase from "./UiShowcase";
import OnboardingPage from "@/pages/auth/OnboardingPage";
import { ToastProvider } from "@/shared/ui";
import Layout from "./Layout";
import RequireRole from "./RequireRole";
import SystemPage from "./SystemPage";
import LoginPage from "@/pages/auth/LoginPage";
import ProfilePage from "@/pages/auth/ProfilePage";
import InboxPage from "@/pages/auth/InboxPage";
import CatalogPage from "@/pages/catalog/CatalogPage";
import EventPage from "@/pages/catalog/EventPage";
import CheckoutPage from "@/pages/catalog/CheckoutPage";
import TicketsPage from "@/pages/tickets/TicketsPage";
import TicketPage from "@/pages/tickets/TicketPage";
import EmailTicketPage from "@/pages/tickets/EmailTicketPage";
import TransferPage from "@/pages/tickets/TransferPage";
import TransferInvitePage from "@/pages/tickets/TransferInvitePage";
import SouvenirsPage from "@/pages/tickets/SouvenirsPage";
import MarketPage from "@/pages/market/MarketPage";
import OrganizerDashboardPage from "@/pages/organizer/DashboardPage";
import NewEventPage from "@/pages/organizer/NewEventPage";
import OrganizerEventPage from "@/pages/organizer/EventPage";
import AdminDashboardPage from "@/pages/admin/DashboardPage";
import ApplicationsPage from "@/pages/admin/ApplicationsPage";
import UsersPage from "@/pages/admin/UsersPage";

const GatePage = lazy(() => import("@/pages/gate/GatePage"));

export default function Router() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {import.meta.env.DEV && (
              <Route path="/dev/ui" element={<UiShowcase />} />
            )}
            <Route path="/" element={<CatalogPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/events/:id" element={<EventPage />} />
            <Route path="/market" element={<MarketPage />} />
            <Route path="/t/:token" element={<EmailTicketPage />} />

            <Route element={<RequireRole />}>
              <Route path="/onboarding" element={<OnboardingPage />} />
            </Route>
            <Route element={<RequireRole role="participant" />}>
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/inbox" element={<InboxPage />} />
              <Route path="/checkout/:holdId" element={<CheckoutPage />} />
              <Route path="/tickets" element={<TicketsPage />} />
              <Route path="/tickets/:id" element={<TicketPage />} />
              <Route path="/tickets/:id/transfer" element={<TransferInvitePage />} />
              <Route path="/transfer/:id" element={<TransferPage />} />
              <Route path="/souvenirs" element={<SouvenirsPage />} />
            </Route>
            <Route element={<RequireRole role="organizer" />}>
              <Route path="/organizer" element={<OrganizerDashboardPage />} />
              <Route path="/organizer/events/new" element={<NewEventPage />} />
              <Route path="/organizer/events/:id" element={<OrganizerEventPage />} />
            </Route>
            <Route element={<RequireRole role="controller" />}>
              <Route
                path="/gate"
                element={
                  <Suspense fallback={<div role="status">Բեռնվում է…</div>}>
                    <GatePage />
                  </Suspense>
                }
              />
            </Route>
            <Route element={<RequireRole role="admin" />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/applications" element={<ApplicationsPage />} />
              <Route path="/admin/users" element={<UsersPage />} />
            </Route>
            <Route path="*" element={<SystemPage status={404} />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
