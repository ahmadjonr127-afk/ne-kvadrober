/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'system-ui', 'sans-serif'],
      },
      colors: {
        lapki: {
          bg: 'var(--bg-canvas)',
          card: 'var(--bg-card)',
          elevated: 'var(--bg-elevated)',
          soft: 'var(--bg-soft)',
          ink: 'var(--text-primary)',
          muted: 'var(--text-secondary)',
          subtle: 'var(--text-tertiary)',
          accent: 'var(--accent)',
          accentDeep: 'var(--accent-deep)',
          accentSoft: 'var(--accent-soft)',
          emerald: 'var(--emerald)',
          emeraldSoft: 'var(--emerald-soft)',
          azure: 'var(--azure)',
          azureSoft: 'var(--azure-soft)',
          coral: '#FF453A',
        },
      },
      boxShadow: {
        'glass-dock': '0 14px 36px -6px rgba(0, 0, 0, 0.14), inset 0 1px 1px rgba(255, 255, 255, 0.72)',
        'glass-card': '0 8px 28px -4px rgba(0, 0, 0, 0.06)',
        'cta-orange': '0 10px 26px -4px rgba(255, 107, 53, 0.38)',
      },
    },
  },
  plugins: [],
};
