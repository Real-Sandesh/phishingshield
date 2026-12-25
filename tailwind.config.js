/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0A0F1C",
        surface: "#111827",
        card: "#1A2234",
        border: "#252F45",
        primary: "#3B82F6",
        accent: "#22D3EE",
        purple: "#8B5CF6",
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "14px",
        lg: "18px",
        xl: "24px",
      },
      boxShadow: {
        card: "0 4px 24px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.2)",
        glow: "0 0 32px rgba(59,130,246,0.15)",
        "glow-accent": "0 0 32px rgba(34,211,238,0.15)",
      },
    },
  },
  plugins: [],
}