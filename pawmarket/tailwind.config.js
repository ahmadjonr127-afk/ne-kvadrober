/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FF6B35',
          light: '#FF8E53',
          dark: '#E55A25',
        },
        surface: {
          light: '#F6F7FB',
          dark: '#0B0F17',
        },
        card: {
          light: '#FFFFFF',
          dark: '#141923',
        },
        tg: {
          blue: '#2AABEE',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'Segoe UI',
          'sans-serif',
        ],
        display: [
          'Manrope',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(15, 23, 42, 0.06), 0 2px 8px -2px rgba(15, 23, 42, 0.04)',
        'glow': '0 10px 30px -5px rgba(255, 107, 53, 0.35)',
        'card-hover': '0 14px 32px -8px rgba(15, 23, 42, 0.12)',
      },
    },
  },
  plugins: [],
};
