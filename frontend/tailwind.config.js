/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#0A1F16',
          900: '#102C20',
          800: '#173B2A',
          700: '#1F4D37',
          600: '#276346',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        cream: {
          50: '#FCFBF7',
          100: '#FAF8F0',
          200: '#F2EFE2',
        },
        sun: {
          50: '#FEFCE8',
          100: '#FEF9C3',
          200: '#FEF08A',
          300: '#FDE047',
          400: '#FACC15',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(16, 44, 32, 0.08)',
        card: '0 4px 20px -4px rgba(16, 44, 32, 0.06)',
      },
    },
  },
  plugins: [],
};
