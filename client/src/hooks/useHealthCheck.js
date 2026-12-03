import { useCallback, useEffect } from 'react';
import { fetchHealthStatus } from '../services/healthService';
import { useAppStore } from '../store/useAppStore';

export function useHealthCheck() {
  const { apiStatus, healthData, error, setHealthLoading, setHealthSuccess, setHealthError } =
    useAppStore();

  const refresh = useCallback(async () => {
    setHealthLoading();
    try {
      const response = await fetchHealthStatus();
      setHealthSuccess(response.data);
    } catch (err) {
      setHealthError(err);
    }
  }, [setHealthLoading, setHealthSuccess, setHealthError]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { apiStatus, healthData, error, refresh };
}
