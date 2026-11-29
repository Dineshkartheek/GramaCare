/** @type {import('tailwindcss').Config} */
export default {
  // Paths are relative to the single project root (where `npm run build` runs).
  content: ['./client/index.html', './client/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Calming, trustworthy healthcare teal/green palette.
        brand: {
          50: '#ecfdf6',
          100: '#d1fae7',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px rgba(6, 95, 70, 0.08)',
      },
    },
  },
  plugins: [],
};
