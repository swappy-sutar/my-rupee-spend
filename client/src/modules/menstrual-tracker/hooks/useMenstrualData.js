import { useCallback, useEffect } from 'react';
import { useMenstrualStore } from '../store/useMenstrualStore';

export function useMenstrualDashboardData() {
  const dashboard = useMenstrualStore((s) => s.dashboard);
  const insights = useMenstrualStore((s) => s.insights);
  const isLoadingDashboard = useMenstrualStore((s) => s.isLoadingDashboard);
  const isLoadingInsights = useMenstrualStore((s) => s.isLoadingInsights);
  const error = useMenstrualStore((s) => s.error);
  const fetchDashboard = useMenstrualStore((s) => s.fetchDashboard);
  const fetchInsights = useMenstrualStore((s) => s.fetchInsights);

  const refresh = useCallback(() => {
    fetchDashboard();
    fetchInsights();
  }, [fetchDashboard, fetchInsights]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    dashboard,
    insights,
    isLoading: isLoadingDashboard || isLoadingInsights,
    error,
    refresh,
  };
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
