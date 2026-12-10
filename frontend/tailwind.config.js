/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#123D35', // Deep Emerald (Rooms theme primary)
          accent: '#C5A46D',  // Champagne Gold (Rooms theme accent)
          ivory: '#F7F4ED',   // Warm Ivory (Rooms theme canvas)
          ink: '#26332F',     // Deep Ink (Rooms theme body text)
          line: '#E8E2D6',    // Warm Sand (Rooms theme borders)
        },
        royal: {
          50: '#F7F4ED',
          100: '#F3E7CC',
          200: '#E8D5AA',
          400: '#D4B782',
          500: '#C5A46D',
          600: '#1B5247',
          700: '#123D35',
          800: '#0E2F29',
          900: '#26332F',
        },
        // Public Website & Hotel Information pages (Member 1)
        hotel: {
          emerald: '#123D35',
          'emerald-dark': '#0C2B26',
          gold: '#C5A46D',
          'gold-dark': '#A8894F',
          ivory: '#F7F4ED',
          charcoal: '#26332F',
          beige: '#E8E2D6',
        },
        // Map neutral stone scale globally to the Rooms page ivory / sand / emerald-ink palette
        stone: {
          50: '#F7F4ED',
          100: '#F2EDE2',
          200: '#E8E2D6',
          300: '#D6CCBC',
          400: '#8F9B96',
          500: '#5C6B66',
          600: '#3D4D48',
          700: '#26332F',
          800: '#16463D',
          900: '#123D35',
          950: '#0E2F29',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      // Tailwind v3 has no `xs` steps for these; several pages already use them.
      boxShadow: {
        xs: '0 1px 2px 0 rgb(18 61 53 / 0.05)',
        soft: '0 12px 32px -12px rgb(18 61 53 / 0.22)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
