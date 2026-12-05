import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ExpenseFormModal } from '../components/expenses/ExpenseFormModal';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { DashboardHeader } from '../components/layout/DashboardHeader';
import { Sidebar } from '../components/layout/Sidebar';
import { HabitFormModal } from '../components/personalHabits/HabitFormModal';
import { ToastContainer } from '../components/ui/ToastContainer';
import { useDashboardStore } from '../store/useDashboardStore';
import { usePersonalHabitStore } from '../store/usePersonalHabitStore';
import { useToastStore } from '../store/useToastStore';

export function MainLayout() {
  const { pathname } = useLocation();
  const isIntimacy = pathname.startsWith('/intimacy');
  const isMenstrual = pathname.startsWith('/menstrual-tracker');
  const isPersonalHabits = pathname.startsWith('/personal-habits');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showHabitQuickAdd, setShowHabitQuickAdd] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('myspend_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const fetchDashboard = useDashboardStore((state) => state.fetchDashboard);
  const partner = usePersonalHabitStore((state) => state.partner);
  const createHabitRecord = usePersonalHabitStore((state) => state.createRecord);
  const fetchHabitStats = usePersonalHabitStore((state) => state.fetchStatistics);
  const addToast = useToastStore((state) => state.addToast);

  const handleQuickAdd = () => {
    if (isPersonalHabits) {
      setShowHabitQuickAdd(true);
    } else {
      setShowQuickAdd(true);
    }
  };

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('myspend_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return (
    <div
      className={`flex min-h-screen text-sw-text ${
        isIntimacy || isPersonalHabits
          ? 'intimacy-romance-theme rm-shell'
          : isMenstrual
          ? 'menstrual-theme mc-shell'
          : 'bg-sw-bg'
      }`}
    >
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        onQuickAdd={handleQuickAdd}
      />

      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <DashboardHeader
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={toggleSidebar}
        />

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-clip px-4 pb-24 pt-20 lg:px-6 lg:pb-8">
          <Outlet />
        </main>
      </div>

      <BottomNavigation onQuickAdd={handleQuickAdd} />
      <ToastContainer />

      <ExpenseFormModal
        isOpen={showQuickAdd}
        quickMode
        title="Quick Add Expense"
        onClose={() => setShowQuickAdd(false)}
        onSuccess={() => {
          addToast({ type: 'success', message: 'Expense saved!' });
          fetchDashboard();
        }}
      />

      <HabitFormModal
        isOpen={showHabitQuickAdd}
        onClose={() => setShowHabitQuickAdd(false)}
        partner={partner}
        onSubmit={async (payload) => {
          await createHabitRecord(payload);
          await fetchHabitStats();
        }}
      />
    </div>
  );
}
