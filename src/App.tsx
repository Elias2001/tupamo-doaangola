import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { SpeedInsights } from "@vercel/speed-insights/react";
// Legacy localStorage cleanup
if (typeof window !== "undefined") {
  localStorage.removeItem("doaangola_view_context");
}
import { OfflineIndicator } from "@/components/layout/OfflineIndicator";
import { PageLoadingSpinner } from "@/components/ui/page-loading-spinner";

// Lazy load all pages for code splitting
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const Donors = lazy(() => import("./pages/Donors"));
const Requests = lazy(() => import("./pages/Requests"));
const MyDonations = lazy(() => import("./pages/MyDonations"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Settings = lazy(() => import("./pages/Settings"));

const Campaigns = lazy(() => import("./pages/Campaigns"));
const CampaignPublic = lazy(() => import("./pages/CampaignPublic"));
const CampaignParticipants = lazy(() => import("./pages/CampaignParticipants"));
const ActiveRequests = lazy(() => import("./pages/ActiveRequests"));
const MyVolunteers = lazy(() => import("./pages/MyVolunteers"));
const RequestDonation = lazy(() => import("./pages/RequestDonation"));
const TrackRequest = lazy(() => import("./pages/TrackRequest"));
const Analytics = lazy(() => import("./pages/Analytics"));
const RequestVolunteers = lazy(() => import("./pages/RequestVolunteers"));
const EmailUnsubscribe = lazy(() => import("./pages/EmailUnsubscribe"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Stock = lazy(() => import("./pages/Stock"));
const Rewards = lazy(() => import("./pages/Rewards"));
const RewardsManagement = lazy(() => import("./pages/RewardsManagement"));
const Organizations = lazy(() => import("./pages/Organizations"));
const OrganizationMembers = lazy(() => import("./pages/OrganizationMembers"));
const Scheduling = lazy(() => import("./pages/Scheduling"));
const VerifyCertificate = lazy(() => import("./pages/VerifyCertificate"));
const Reports = lazy(() => import("./pages/Reports"));

const NotFound = lazy(() => import("./pages/NotFound"));

// Configure QueryClient with intelligent caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes before data is considered stale
      gcTime: 1000 * 60 * 30, // 30 minutes cache time (formerly cacheTime)
      retry: 2,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

const App = () => (
  <HelmetProvider>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <SpeedInsights />
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AuthProvider>
              <OfflineIndicator />
              <Suspense fallback={<PageLoadingSpinner />}>
                <Routes>
                  {/* Public routes */}
                  <Route path="/" element={<Navigate to="/auth" replace />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/campaign/:id" element={<CampaignPublic />} />
                  <Route path="/track-request" element={<TrackRequest />} />
                  <Route path="/unsubscribe" element={<EmailUnsubscribe />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/verify-certificate" element={<VerifyCertificate />} />
                  <Route path="/access-denied" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/request-donation" element={<RequestDonation />} />

                  {/* Authenticated routes (any logged-in user) */}
                  <Route path="/dashboard" element={<ProtectedRoute requiredPermission="authenticated"><Dashboard /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute requiredPermission="authenticated"><Profile /></ProtectedRoute>} />
                  <Route path="/notifications" element={<ProtectedRoute requiredPermission="authenticated"><Notifications /></ProtectedRoute>} />
                  <Route path="/scheduling" element={<ProtectedRoute requiredPermission="authenticated"><Scheduling /></ProtectedRoute>} />
                  <Route path="/campaigns" element={<ProtectedRoute requiredPermission="authenticated"><Campaigns /></ProtectedRoute>} />

                  {/* Donor-only routes */}
                  <Route path="/my-donations" element={<ProtectedRoute requiredPermission="donor"><MyDonations /></ProtectedRoute>} />
                  <Route path="/active-requests" element={<ProtectedRoute requiredPermission="donor"><ActiveRequests /></ProtectedRoute>} />
                  <Route path="/my-volunteers" element={<ProtectedRoute requiredPermission="donor"><MyVolunteers /></ProtectedRoute>} />
                  
                  <Route path="/rewards" element={<ProtectedRoute requiredPermission="donor"><Rewards /></ProtectedRoute>} />

                  {/* Operational routes (Staff: Technician, Manager, Admin) */}
                  <Route path="/donors" element={<ProtectedRoute requiredPermission="operate"><Donors /></ProtectedRoute>} />
                  <Route path="/stock" element={<ProtectedRoute requiredPermission="operate"><Stock /></ProtectedRoute>} />

                  {/* Management routes (Manager, Org Admin, System Admin) */}
                  <Route path="/requests" element={<ProtectedRoute requiredPermission="manage"><Requests /></ProtectedRoute>} />
                  <Route path="/campaigns/:id/participants" element={<ProtectedRoute requiredPermission="manage"><CampaignParticipants /></ProtectedRoute>} />
                  <Route path="/requests/:id/volunteers" element={<ProtectedRoute requiredPermission="manage"><RequestVolunteers /></ProtectedRoute>} />
                  <Route path="/analytics" element={<ProtectedRoute requiredPermission="manage"><Analytics /></ProtectedRoute>} />
                  <Route path="/reports" element={<ProtectedRoute requiredPermission="manage"><Reports /></ProtectedRoute>} />
                  <Route path="/rewards-management" element={<ProtectedRoute requiredPermission="manage"><RewardsManagement /></ProtectedRoute>} />
                  <Route path="/organization-members" element={<ProtectedRoute requiredPermission="manage"><OrganizationMembers /></ProtectedRoute>} />

                  {/* Admin-only routes (System Admin) */}
                  <Route path="/settings" element={<ProtectedRoute requiredPermission="admin"><Settings /></ProtectedRoute>} />
                  <Route path="/organizations" element={<ProtectedRoute requiredPermission="admin"><Organizations /></ProtectedRoute>} />

                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </HelmetProvider>
);

export default App;
