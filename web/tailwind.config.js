/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        deel: {
          blue:   '#1A56DB',
          indigo: '#4F46E5',
          green:  '#057A55',
          red:    '#C81E1E',
          amber:  '#B45309',
          gray:   '#374151',
        },
      },
    },
  },
  plugins: [],
};
