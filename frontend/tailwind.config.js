/** Shades come from CSS variables so the admin can change the theme without a rebuild. */
const themed = (name) =>
  Object.fromEntries([300, 400, 500, 950].map((shade) => [shade, `rgb(var(--${name}-${shade}) / <alpha-value>)`]));

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: { brand: themed('brand'), accent: themed('accent') },
    },
  },
  plugins: [],
};
