const PROD_API_URL = 'https://my-rupee-spend-api.onrender.com/api/v1';
const envApiUrl = import.meta.env.VITE_API_BASE_URL;
const isLocalhostUrl = typeof envApiUrl === 'string' && envApiUrl.includes('localhost');

export const APP_CONFIG = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'my₹spend',
  tagline: 'Your Money. Your Journey.',
  apiBaseUrl: import.meta.env.PROD
    ? envApiUrl && !isLocalhostUrl
      ? envApiUrl
      : PROD_API_URL
    : envApiUrl || 'http://localhost:5000/api/v1',
  defaultTimezone: import.meta.env.VITE_DEFAULT_TIMEZONE || 'Asia/Kolkata',
  defaultCurrency: import.meta.env.VITE_DEFAULT_CURRENCY || 'INR',
});
