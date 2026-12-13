import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#FCFAF5",
          100: "#F7F2E8",
          200: "#EFE7D6",
          300: "#E2D5BC",
        },
        forest: {
          50: "#EAF2EE",
          100: "#CFE1D8",
          400: "#5D967B",
          300: "#7BA592",
          500: "#2F6B54",
          600: "#205541",
          700: "#174635",
          800: "#103A2C",
          900: "#0A2A20",
        },
        amber: {
          100: "#FBEFD6",
          200: "#F6DFAC",
          400: "#E9B45B",
          500: "#D99A35",
          600: "#BC7D22",
        },
        clay: {
          100: "#F6E4DA",
          500: "#B85C3A",
          600: "#9A482B",
        },
        ink: {
          400: "#7A756B",
          600: "#4A463F",
          800: "#2A2722",
          900: "#171512",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        display: [
          "Iowan Old Style",
          "Palatino Linotype",
          "Book Antiqua",
          "Georgia",
          "serif",
        ],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(22, 38, 30, 0.04), 0 12px 32px -20px rgba(22, 38, 30, 0.28)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};

export default config;
