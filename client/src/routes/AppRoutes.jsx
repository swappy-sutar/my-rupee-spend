import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { useAuthStore } from '../store/useAuthStore';
import { GuestRoute } from './GuestRoute';
import { ProtectedRoute } from './ProtectedRoute';

const LandingPage = lazy(() =>
  import('../pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);

const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ExpensesPage = lazy(() =>
  import('../pages/ExpensesPage').then((m) => ({ default: m.ExpensesPage }))
);
const AddExpensePage = lazy(() =>
  import('../pages/AddExpensePage').then((m) => ({ default: m.AddExpensePage }))
);
const CategoriesPage = lazy(() =>
  import('../pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage }))
);
const BudgetsPage = lazy(() =>
  import('../pages/BudgetsPage').then((m) => ({ default: m.BudgetsPage }))
);
const TripsPage = lazy(() =>
  import('../pages/TripsPage').then((m) => ({ default: m.TripsPage }))
);
const TripDetailPage = lazy(() =>
  import('../pages/TripDetailPage').then((m) => ({ default: m.TripDetailPage }))
);
const SharedTripsPage = lazy(() =>
  import('../pages/SharedTripsPage').then((m) => ({ default: m.SharedTripsPage }))
);
const SharedTripDetailPage = lazy(() =>
  import('../pages/SharedTripDetailPage').then((m) => ({ default: m.SharedTripDetailPage }))
);
const PartnerMoneyPage = lazy(() =>
  import('../pages/PartnerMoneyPage').then((m) => ({ default: m.PartnerMoneyPage }))
);
const PartnerTransferDetailPage = lazy(() =>
  import('../pages/PartnerTransferDetailPage').then((m) => ({
    default: m.PartnerTransferDetailPage,
  }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const ReportsPage = lazy(() =>
  import('../pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-sw-primary" />
    </div>
  );
}

function HomeGate() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitializing = useAuthStore((state) => state.isInitializing);

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sw-bg">
        <div className="flex items-center gap-2 text-sm font-medium text-sw-muted">
          <Loader2 className="h-5 w-5 animate-spin text-sw-primary" />
          <span>Restoring session...</span>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <MainLayout /> : <LandingPage />;
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomeGate />}>
          <Route index element={<DashboardPage />} />
        </Route>

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/expenses/add" element={<AddExpensePage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/trips" element={<TripsPage />} />
            <Route path="/trips/:tripId" element={<TripDetailPage />} />
            <Route path="/shared-trips" element={<SharedTripsPage />} />
            <Route path="/shared-trips/:tripId" element={<SharedTripDetailPage />} />
            <Route path="/partner-money" element={<PartnerMoneyPage />} />
            <Route path="/partner-money/transfers/:id" element={<PartnerTransferDetailPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
