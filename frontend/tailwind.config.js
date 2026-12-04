/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: {
          50: '#fdf9ef',
          100: '#faf0d6',
          600: '#b4832c',
          700: '#946722',
          800: '#78521f',
          900: '#1f2937',
        },
      },
    },
  },
  plugins: [],
};
