module.exports = {
  content: ["./src/admin/**/*.{js,jsx,ts,tsx}"],
  prefix: "tw-",
  important: ".admin-body",
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef2ff",
          600: "#4f46e5",
          700: "#4338ca",
        },
      },
    },
  },
  plugins: [],
};
