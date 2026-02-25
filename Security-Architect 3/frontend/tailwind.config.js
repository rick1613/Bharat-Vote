/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        saffron: '#FF9933',
        'saffron-dark': '#E68A2E',
        india: {
          green: '#138808',
          'green-dark': '#0F6B06',
        },
        navy: '#1B3A5F',
        'navy-dark': '#152D4A',
      },
      fontFamily: {
        sans: ['PT Sans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
