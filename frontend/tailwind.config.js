/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1d4ed8",
        saffron: "#f97316",
        indiaGreen: "#16a34a"
      }
    },
  },
  plugins: [],
}
