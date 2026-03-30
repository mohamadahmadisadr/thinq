/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:    ["'DM Sans'", 'sans-serif'],
        display: ["'DM Serif Display'", 'serif'],
      },
      colors: {
        ink: {
          50:  '#f7f6f3', 100: '#edebe4', 200: '#d8d4c8', 300: '#bfb9a8',
          400: '#a39b88', 500: '#8a806c', 600: '#716757', 700: '#5c5347',
          800: '#4a4339', 900: '#3d382f', 950: '#211e18',
        },
        thinq: {
          50:  '#f0f4ff', 100: '#e0e9ff', 200: '#c7d6fe', 300: '#a5b8fd',
          400: '#8193fa', 500: '#6470f3', 600: '#4f52e7', 700: '#4241cc',
          800: '#3737a5', 900: '#313382', 950: '#1e1d4c',
        },
      },
    },
  },
  plugins: [],
}
