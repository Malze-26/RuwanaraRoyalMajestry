/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#123D35', // Deep Emerald
          accent: '#C5A46D',  // Champagne Gold
          ivory: '#F7F4ED',   // Background
          ink: '#26332F',     // Text
          line: '#E8E2D6',    // Borders
        },
        royal: {
          50: '#F7F4ED',
          100: '#E8E2D6',
          600: '#1B5247',
          700: '#123D35',
          800: '#0E2F29',
          900: '#26332F',
        },
        // Public Website & Hotel Information pages
        hotel: {
          emerald: '#123D35',
          'emerald-dark': '#0C2B26',
          gold: '#C5A46D',
          'gold-dark': '#A8894F',
          ivory: '#F7F4ED',
          charcoal: '#26332F',
          beige: '#E8E2D6',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};