export const APP_CONFIG = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'my₹spend',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  defaultTimezone: import.meta.env.VITE_DEFAULT_TIMEZONE || 'Asia/Kolkata',
  defaultCurrency: import.meta.env.VITE_DEFAULT_CURRENCY || 'INR',
});
