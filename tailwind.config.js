/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#050711",
        carbon: "#0A1020",
        fog: "#EAF0FF",
        mist: "#9AA7C2",
        signal: "#65E0FF",
        solar: "#F6C66B",
        iris: "#8D7CFF",
        mint: "#7EE0B8",
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', "Segoe UI", "system-ui", "sans-serif"],
        sans: ['"Inter Variable"', "Segoe UI", "system-ui", "sans-serif"],
      },
      boxShadow: {
        signal: "0 0 40px rgba(101, 224, 255, 0.18)",
        panel: "0 24px 80px rgba(0, 0, 0, 0.35)",
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.04)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -12px, 0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% center" },
          "100%": { backgroundPosition: "-20% center" },
        },
      },
      animation: {
        "pulse-soft": "pulse-soft 4s ease-in-out infinite",
        "float-slow": "float-slow 7s ease-in-out infinite",
        shimmer: "shimmer 8s linear infinite",
      },
    },
  },
  plugins: [],
};
