/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        neonBlue: '#00B4D8',
        saffron: '#FF8C00',
        deepBlack: '#000000',
        glass: 'rgba(0, 0, 0, 0.7)',
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'Nunito Sans', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
