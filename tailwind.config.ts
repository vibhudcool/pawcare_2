import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        elevated: "var(--elevated)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        rose: {
          DEFAULT: "#E8A0BF",
          50: "#FDF2F6",
          100: "#FBE4EC",
          200: "#F6C9D9",
          300: "#E8A0BF",
          400: "#DE7FA6",
          500: "#CE5F8C",
          600: "#A64D79",
          700: "#8A3D63",
          800: "#6B2F4D",
          900: "#4A2036",
        },
        lavender: {
          DEFAULT: "#B8A4E3",
          50: "#F5F2FC",
          100: "#EBE5F9",
          200: "#D9CEF2",
          300: "#B8A4E3",
          400: "#9C82D6",
          500: "#8266C4",
          600: "#6B52A8",
          700: "#553F86",
        },
        cream: "#FFF8F2",
        deeprose: "#A64D79",
        midnight: "#18121E",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
        hand: ["var(--font-hand)"],
      },
      borderRadius: {
        xl: "1.25rem",
        "2xl": "1.6rem",
        "3xl": "2rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(58, 30, 45, 0.04), 0 12px 32px -20px rgba(58, 30, 45, 0.35)",
        lift: "0 2px 6px rgba(58, 30, 45, 0.05), 0 24px 48px -28px rgba(58, 30, 45, 0.45)",
        glow: "0 0 0 1px rgba(232, 160, 191, 0.35), 0 18px 46px -22px rgba(232, 160, 191, 0.75)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-12px) rotate(1.5deg)" },
        },
        "heart-beat": {
          "0%, 100%": { transform: "scale(1)" },
          "14%": { transform: "scale(1.09)" },
          "28%": { transform: "scale(1)" },
          "42%": { transform: "scale(1.09)" },
          "70%": { transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(232,160,191,0.45)" },
          "50%": { boxShadow: "0 0 0 14px rgba(232,160,191,0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        "scale-in": "scale-in 0.25s ease-out both",
        float: "float 8s ease-in-out infinite",
        "heart-beat": "heart-beat 2.4s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
        "slide-up": "slide-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both",
        "glow-pulse": "glow-pulse 2.6s ease-out infinite",
      },
      backgroundImage: {
        "rose-lavender": "linear-gradient(135deg, #E8A0BF 0%, #B8A4E3 100%)",
        "romantic-glow":
          "radial-gradient(1200px 520px at 12% -10%, rgba(232,160,191,0.30), transparent 60%), radial-gradient(900px 460px at 92% 0%, rgba(184,164,227,0.28), transparent 55%)",
      },
    },
  },
  plugins: [],
};

export default config;
