/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sw: {
          bg: 'rgb(var(--sw-bg-rgb) / <alpha-value>)',
          surface: 'rgb(var(--sw-surface-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--sw-elevated-rgb) / <alpha-value>)',
          text: 'rgb(var(--sw-text-rgb) / <alpha-value>)',
          muted: 'rgb(var(--sw-muted-rgb) / <alpha-value>)',
          border: 'rgb(var(--sw-border-rgb) / <alpha-value>)',
          primary: 'rgb(var(--sw-primary-rgb) / <alpha-value>)',
          accentSubtle: 'rgb(var(--sw-accent-subtle-rgb) / <alpha-value>)',
          brand: 'rgb(var(--sw-brand-rgb) / <alpha-value>)',
          brandSecondary: 'rgb(var(--sw-brand-secondary-rgb) / <alpha-value>)',
          brandAccent: 'rgb(var(--sw-brand-accent-rgb) / <alpha-value>)',
          brandLight: 'rgb(var(--sw-brand-light-rgb) / <alpha-value>)',
          brandSoft: 'rgb(var(--sw-brand-soft-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
