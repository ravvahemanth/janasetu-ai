/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: {
          50: '#FAF9F6',
          100: '#F4F2EC',
          200: '#E8E4DA',
        },
        navy: {
          700: '#1E3A5F',
          800: '#152842',
          900: '#0F172A',
          950: '#0A101E',
        },
        teal: {
          600: '#0D9488',
          700: '#0F766E',
        },
        emerald: {
          600: '#059669',
          700: '#047857',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Noto Sans Telugu"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -6px rgba(15, 23, 42, 0.08), 0 1px 4px -1px rgba(15, 23, 42, 0.04)',
        card: '0 2px 12px -2px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.03)',
      },
    },
  },
  plugins: [],
}
