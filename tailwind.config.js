/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./permissions_modal.html"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        arabic: ['IBM Plex Sans Arabic', 'Cairo', 'sans-serif'],
      },
      colors: {
        slate: {
          850: '#0f172a',
          950: '#020617',
        }
      }
    },
  },
  plugins: [],
};
