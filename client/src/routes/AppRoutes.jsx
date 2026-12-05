import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { IntimacyLockScreen } from '../components/security/IntimacyLockScreen';
import { MainLayout } from '../layouts/MainLayout';
import { useAuthStore } from '../store/useAuthStore';
import { useIntimacyLockStore } from '../store/useIntimacyLockStore';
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
const IntimacyDashboardPage = lazy(() =>
  import('../pages/intimacy/IntimacyDashboardPage').then((m) => ({
    default: m.IntimacyDashboardPage,
  }))
);
const IntimacyAddRecordPage = lazy(() =>
  import('../pages/intimacy/IntimacyAddRecordPage').then((m) => ({
    default: m.IntimacyAddRecordPage,
  }))
);
const IntimacyHistoryPage = lazy(() =>
  import('../pages/intimacy/IntimacyHistoryPage').then((m) => ({
    default: m.IntimacyHistoryPage,
  }))
);
const IntimacyRecordDetailsPage = lazy(() =>
  import('../pages/intimacy/IntimacyRecordDetailsPage').then((m) => ({
    default: m.IntimacyRecordDetailsPage,
  }))
);
const IntimacyStatisticsPage = lazy(() =>
  import('../pages/intimacy/IntimacyStatisticsPage').then((m) => ({
    default: m.IntimacyStatisticsPage,
  }))
);
const MenstrualDashboardPage = lazy(() =>
  import('../modules/menstrual-tracker/pages/MenstrualDashboardPage').then((m) => ({
    default: m.MenstrualDashboardPage,
  }))
);
const MenstrualCalendarPage = lazy(() =>
  import('../modules/menstrual-tracker/pages/MenstrualCalendarPage').then((m) => ({
    default: m.MenstrualCalendarPage,
  }))
);
const MenstrualLogPeriodPage = lazy(() =>
  import('../modules/menstrual-tracker/pages/MenstrualLogPeriodPage').then((m) => ({
    default: m.MenstrualLogPeriodPage,
  }))
);
const MenstrualSymptomsPage = lazy(() =>
  import('../modules/menstrual-tracker/pages/MenstrualSymptomsPage').then((m) => ({
    default: m.MenstrualSymptomsPage,
  }))
);
const MenstrualHistoryPage = lazy(() =>
  import('../modules/menstrual-tracker/pages/MenstrualHistoryPage').then((m) => ({
    default: m.MenstrualHistoryPage,
  }))
);
const PersonalHabitsDashboardPage = lazy(() =>
  import('../pages/personalHabits/PersonalHabitsDashboardPage').then((m) => ({
    default: m.PersonalHabitsDashboardPage,
  }))
);
const PersonalHabitsHistoryPage = lazy(() =>
  import('../pages/personalHabits/PersonalHabitsHistoryPage').then((m) => ({
    default: m.PersonalHabitsHistoryPage,
  }))
);
const PersonalHabitsStatsPage = lazy(() =>
  import('../pages/personalHabits/PersonalHabitsStatsPage').then((m) => ({
    default: m.PersonalHabitsStatsPage,
  }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-sw-primary" />
    </div>
  );
}

function IntimacyVaultGate({ children }) {
  const isIntimacyLocked = useIntimacyLockStore((s) => s.isLocked);
  if (isIntimacyLocked) {
    return <IntimacyLockScreen />;
  }
  return children || <Outlet />;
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

const MODAL_ROUTE_PATTERNS = [
  /^\/intimacy\/new\/?$/,
  /^\/intimacy\/records\/[^/]+\/edit\/?$/,
  /^\/menstrual-tracker\/log-period\/?$/,
];

function isModalRoute(pathname) {
  return MODAL_ROUTE_PATTERNS.some((re) => re.test(pathname));
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (isModalRoute(pathname)) return;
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
  const location = useLocation();
  const lastBackgroundLocationRef = useRef(null);
  const wasInIntimacyRef = useRef(false);
  const currentIsModal = isModalRoute(location.pathname);
  const isIntimacyRoute = location.pathname.startsWith('/intimacy');
  const lockIntimacyNow = useIntimacyLockStore((s) => s.lockNow);

  useEffect(() => {
    if (!currentIsModal) {
      lastBackgroundLocationRef.current = location;
    }
  }, [currentIsModal, location]);

  useEffect(() => {
    if (wasInIntimacyRef.current && !isIntimacyRoute) {
      lockIntimacyNow();
    }
    wasInIntimacyRef.current = isIntimacyRoute;
  }, [isIntimacyRoute, lockIntimacyNow]);

  const backgroundLocation = currentIsModal
    ? location.state?.backgroundLocation ||
      lastBackgroundLocationRef.current || {
        ...location,
        pathname: location.pathname.startsWith('/intimacy')
          ? '/intimacy'
          : '/menstrual-tracker',
        search: '',
      }
    : null;

  return (
    <Suspense fallback={<PageFallback />}>
      <ScrollToTop />
      <Routes location={backgroundLocation || location}>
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
            <Route path="/shared-trips" element={<SharedTripsPage />} />
            <Route path="/shared-trips/:tripId" element={<SharedTripDetailPage />} />
            <Route path="/partner-money" element={<PartnerMoneyPage />} />
            <Route path="/partner-money/transfers/:id" element={<PartnerTransferDetailPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route element={<IntimacyVaultGate />}>
              <Route path="/intimacy" element={<IntimacyDashboardPage />} />
              <Route path="/intimacy/new" element={<IntimacyAddRecordPage />} />
              <Route path="/intimacy/records/:id/edit" element={<IntimacyAddRecordPage />} />
              <Route path="/intimacy/records/:id" element={<IntimacyRecordDetailsPage />} />
              <Route path="/intimacy/history" element={<IntimacyHistoryPage />} />
              <Route path="/intimacy/calendar" element={<Navigate to="/intimacy" replace />} />
              <Route path="/intimacy/statistics" element={<IntimacyStatisticsPage />} />
              <Route path="/intimacy/privacy" element={<Navigate to="/settings" replace />} />
            </Route>
            <Route path="/menstrual-tracker" element={<MenstrualDashboardPage />} />
            <Route path="/menstrual-tracker/calendar" element={<MenstrualCalendarPage />} />
            <Route path="/menstrual-tracker/log-period" element={<MenstrualLogPeriodPage />} />
            <Route path="/menstrual-tracker/symptoms" element={<MenstrualSymptomsPage />} />
            <Route path="/personal-habits" element={<PersonalHabitsDashboardPage />} />
            <Route path="/personal-habits/history" element={<PersonalHabitsHistoryPage />} />
            <Route path="/personal-habits/statistics" element={<PersonalHabitsStatsPage />} />
            <Route
              path="/menstrual-tracker/insights"
              element={<Navigate to="/menstrual-tracker" replace />}
            />
            <Route path="/menstrual-tracker/history" element={<MenstrualHistoryPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {currentIsModal && (
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route element={<IntimacyVaultGate />}>
              <Route path="/intimacy/new" element={<IntimacyAddRecordPage />} />
              <Route path="/intimacy/records/:id/edit" element={<IntimacyAddRecordPage />} />
            </Route>
            <Route path="/menstrual-tracker/log-period" element={<MenstrualLogPeriodPage />} />
          </Route>
        </Routes>
      )}
    </Suspense>
  );
}
