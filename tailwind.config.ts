import type { Config } from "tailwindcss";

/** Colours come from CSS variables in globals.css, so dark mode is automatic. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/constants.ts",
  ],
  // Hover styles only on devices that really hover (no sticky hover on touch).
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        ink: v("ink"),
        muted: v("muted"),
        brand: v("brand"),
        tint: v("tint"),
        success: v("success"),
        warning: v("warning"),
        danger: v("danger"),
        solid: v("solid"),
        line: "var(--line)",
      },
      fontFamily: {
        // Apple devices match the system font first and never download Inter.
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Text",
          "var(--font-inter)",
          "system-ui",
          "sans-serif",
        ],
      },
      borderRadius: { card: "22px", sheet: "34px" },
    },
  },
  plugins: [],
};

export default config;
