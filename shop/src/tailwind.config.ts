import type { Config } from "tailwindcss";

// Дизайн-система: только белый / чёрный / светло-серый, без красного, скруглений и теней.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      white: "#FFFFFF",
      black: "#000000",
      grey: "#F4F4F4",
    },
    borderRadius: { none: "0", DEFAULT: "0" },
    boxShadow: { none: "none", DEFAULT: "none" },
    extend: {
      fontFamily: {
        sans: ['"Helvetica Neue"', "Helvetica", "Arial", "system-ui", "sans-serif"],
      },
      fontSize: {
        micro: ["11px", { lineHeight: "1.2", letterSpacing: "0.04em" }],
        body: ["14px", { lineHeight: "1.4" }],
        title: ["clamp(28px,6vw,64px)", { lineHeight: "0.95", letterSpacing: "-0.02em" }],
      },
    },
  },
  plugins: [],
};
export default config;
