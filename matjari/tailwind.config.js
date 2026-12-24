/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "../shared/**/*.{js,ts,jsx,tsx}",
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['IBM Plex Sans Arabic', 'Inter', 'sans-serif'],
        sans: ['IBM Plex Sans Arabic', 'Inter', 'sans-serif'],
      },
      colors: {
        slate: {
          850: '#0D1E33',
        },
        daidar: {
          navy: '#081525',
          navyHover: '#102A40',
          cyan: '#08BCD4',
          cyanLight: '#4DD8E8',
          gold: '#B8892D',
          blue: '#08BCD4',
          blueHover: '#4DD8E8',
          pill: '#ECFEFF',
          cardBlue: '#F5F8FA',
          bg: '#F5F8FA',
        }
      }
    },
  },
  plugins: [],
}
