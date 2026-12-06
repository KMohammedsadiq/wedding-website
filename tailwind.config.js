/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF8F5',
        cream: '#F3EFE8',
        charcoal: '#242220',
        muted: '#6D6760',
        gold: {
          DEFAULT: '#B8925A',
          light: '#D7BC8E',
          dark: '#95713E',
        },
        sage: {
          DEFAULT: '#6E8272',
          soft: '#EBF0EC',
          dark: '#4F6153',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(36, 34, 32, 0.10)',
        card: '0 2px 12px -2px rgba(36, 34, 32, 0.06)',
      },
    },
  },
  plugins: [],
};
