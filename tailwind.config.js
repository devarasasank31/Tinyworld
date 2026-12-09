/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        charcoal: {
          850: "#172230",
          900: "#0f172a",
          950: "#080c14",
        },
        navy: {
          900: "#0b1120",
          950: "#050810",
        },
        pixel: {
          red: "#ef4444",
          green: "#22c55e",
          blue: "#3b82f6",
          yellow: "#eab308",
          purple: "#a855f7",
          pink: "#ec4899",
          cyan: "#06b6d4",
          orange: "#f97316",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        "display-xs": ["1.125rem", { lineHeight: "1.4", letterSpacing: "-0.02em" }],
      },
      boxShadow: {
        "glow": "0 0 24px rgba(59, 130, 246, 0.15)",
        "glow-sm": "0 0 12px rgba(59, 130, 246, 0.1)",
      },
      animation: {
        "pulse-soft": "pulse-soft 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "place": "place 0.12s ease-out",
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.7", transform: "scale(1.04)" },
        },
        "place": {
          "0%": { transform: "scale(0.4)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
