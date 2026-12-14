import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { ScrollToTop } from './components/common/ScrollToTop';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { SubscriptionsPage } from './pages/public/SubscriptionsPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { RegistrationConfirmationPage } from './pages/public/RegistrationConfirmationPage';
import { ContactPage } from './pages/public/ContactPage';
import { FoundBandPage } from './pages/public/FoundBandPage';
import { FaqPage } from './pages/public/FaqPage';
import { CareersPage } from './pages/public/CareersPage';
import { CareerApplyPage } from './pages/public/CareerApplyPage';
import { CareerStatusPage } from './pages/public/CareerStatusPage';
import { CareerInvoicePage } from './pages/public/CareerInvoicePage';
import { JobDetailPage } from './pages/public/JobDetailPage';

/** Short link from the "payment not verified" SMS: /p/<reference>/<token> */
const PayLinkRedirect: React.FC = () => {
  const { ref = '', token = '' } = useParams();
  return <Navigate to={`/careers/status?ref=${encodeURIComponent(ref)}&t=${encodeURIComponent(token)}&cancelled=1`} replace />;
};
import { We4uGuidePage } from './pages/public/We4uGuidePage';
import { ReturnPolicyPage } from './pages/public/ReturnPolicyPage';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage';
import { TermsPage } from './pages/public/TermsPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { LoginPage } from './pages/public/LoginPage';
import { SignupPage } from './pages/public/SignupPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { OverviewDashboard } from './pages/admin/OverviewDashboard';
import { RegistrationsListPage } from './pages/admin/RegistrationsListPage';
import { RegistrationDetailPage } from './pages/admin/RegistrationDetailPage';
import { ChildrenListPage } from './pages/admin/ChildrenListPage';
import { ChildDetailPage } from './pages/admin/ChildDetailPage';
import { BandsListPage } from './pages/admin/BandsListPage';
import { VendorsListPage } from './pages/admin/VendorsListPage';
import { VendorDetailPage } from './pages/admin/VendorDetailPage';
import { PlansConfigPage } from './pages/admin/PlansConfigPage';
import { SubscriptionsListPage } from './pages/admin/SubscriptionsListPage';
import { PaymentsListPage } from './pages/admin/PaymentsListPage';
import { CommissionsListPage } from './pages/admin/CommissionsListPage';
import { PayoutsListPage } from './pages/admin/PayoutsListPage';
import { IncidentsListPage } from './pages/admin/IncidentsListPage';
import { IncidentDetailPage } from './pages/admin/IncidentDetailPage';
import { EnquiriesListPage } from './pages/admin/EnquiriesListPage';
import { CareerApplicationsPage } from './pages/admin/CareerApplicationsPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { ActivityHistoryPage } from './pages/admin/ActivityHistoryPage';
import { StaffListPage } from './pages/admin/StaffListPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Website Routes with Shared PublicLayout */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/registration/confirmation" element={<RegistrationConfirmationPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/found-band" element={<FoundBandPage />} />
              <Route path="/band/:publicCode" element={<FoundBandPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/careers" element={<CareersPage />} />
              <Route path="/careers/jobs/:jobId" element={<JobDetailPage />} />
              <Route path="/careers/apply/:jobId" element={<CareerApplyPage />} />
              <Route path="/careers/status" element={<CareerStatusPage />} />
              <Route path="/we4u" element={<We4uGuidePage />} />
              <Route path="/return-policy" element={<ReturnPolicyPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Printable job-application invoice (standalone, linked from the payment SMS) */}
            <Route path="/i/:ref/:token" element={<CareerInvoicePage />} />
            <Route path="/careers/invoice" element={<CareerInvoicePage />} />
            <Route path="/p/:ref/:token" element={<PayLinkRedirect />} />

            {/* Admin Login Route (standalone) */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Administrator & Staff Protected Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin', 'support']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<OverviewDashboard />} />
              <Route path="registrations" element={<RegistrationsListPage />} />
              <Route path="registrations/:id" element={<RegistrationDetailPage />} />
              <Route path="children" element={<ChildrenListPage />} />
              <Route path="children/:id" element={<ChildDetailPage />} />
              <Route path="bands" element={<BandsListPage />} />
              <Route path="vendors" element={<VendorsListPage />} />
              <Route path="vendors/:id" element={<VendorDetailPage />} />
              <Route path="plans" element={<PlansConfigPage />} />
              <Route path="subscriptions" element={<SubscriptionsListPage />} />
              <Route path="payments" element={<PaymentsListPage />} />
              <Route path="commissions" element={<CommissionsListPage />} />
              <Route path="payouts" element={<PayoutsListPage />} />
              <Route path="incidents" element={<IncidentsListPage />} />
              <Route path="incidents/:id" element={<IncidentDetailPage />} />
              <Route path="enquiries" element={<EnquiriesListPage />} />
              <Route path="careers" element={<CareerApplicationsPage />} />
              <Route path="staff" element={<StaffListPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="activity" element={<ActivityHistoryPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
};
export default App;
