/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'bas-green': '#219653',      
        'bas-green-dark': '#1d8449',
        'bas-black': '#1D1D1A',
        'bas-darkgray': '#454955',
        'bas-gray': '#989898',
      },
    },
  },
  plugins: [],
  important: true,
};
