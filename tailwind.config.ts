import type { Config } from "tailwindcss";

// Farb-Tokens uebernommen aus DESIGN.md (Lovable-Prototyp "Veganer Stammtisch Augsburg")
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        frost: "var(--color-frost)",
        paper: "var(--color-paper)",
        soft: "var(--color-soft)",
        rule: "var(--color-rule)",
        mine: "var(--color-mine)",
        accent: {
          DEFAULT: "var(--color-accent)",
          strong: "var(--color-accent-strong)",
        },
        "on-accent": "var(--color-on-accent)",
        ink: "var(--color-ink)",
        inkmute: "var(--color-inkmute)",
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
      },
      fontFamily: {
        sans: [
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
