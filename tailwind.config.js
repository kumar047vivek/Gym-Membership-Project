/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sidebar: '#111827',
        canvas: '#F8FAFC',
        brand: {
          DEFAULT: '#16A34A',
          hover: '#15803D',
          light: '#DCFCE7',
          muted: '#86EFAC',
        },
        ink: {
          DEFAULT: '#1F2937',
          secondary: '#64748B',
        },
        line: '#E2E8F0',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
