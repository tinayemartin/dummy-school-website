/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brandGreen: "#0f5f3a",
        brandYellow: "#f2c400",
      },
    },
  },
  plugins: [],
};
