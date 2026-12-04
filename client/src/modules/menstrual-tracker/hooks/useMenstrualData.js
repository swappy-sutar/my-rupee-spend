import { useEffect } from 'react';
import { useMenstrualStore } from '../store/useMenstrualStore';

export function useMenstrualDashboardData() {
  const dashboard = useMenstrualStore((s) => s.dashboard);
  const isLoading = useMenstrualStore((s) => s.isLoadingDashboard);
  const error = useMenstrualStore((s) => s.error);
  const fetchDashboard = useMenstrualStore((s) => s.fetchDashboard);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return { dashboard, isLoading, error, refresh: fetchDashboard };
}

export function useMenstrualInsightsData() {
  const insights = useMenstrualStore((s) => s.insights);
  const isLoading = useMenstrualStore((s) => s.isLoadingInsights);
  const error = useMenstrualStore((s) => s.error);
  const fetchInsights = useMenstrualStore((s) => s.fetchInsights);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  return { insights, isLoading, error, refresh: fetchInsights };
}
