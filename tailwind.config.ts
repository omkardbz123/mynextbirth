import type { Config } from "tailwindcss";

/**
 * Colours come from CSS variables (see globals.css) so the whole site can change
 * mood with the story: data-theme="dawn" (before birth, bright riso paper),
 * "dusk" (the world as it is, colour drained), "bloom" (a world without farms).
 *
 * Scales are semantic, not literal: void-950 is always the page, void-50 is always
 * the strongest ink, and dawn-500 is always the main accent. On light themes the
 * scales are flipped so existing class names keep working.
 */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (prefix: string) =>
  Object.fromEntries(
    [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((n) => [n, v(`${prefix}-${n}`)])
  );

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // "white" is the theme's high-contrast ink: near-white on dark themes, ink on paper.
        white: v("hi"),
        void: scale("void"),
        dawn: scale("dawn"),
        paper: v("paper"),
        ink: v("ink"),
        riso: {
          pink: v("riso-pink"),
          yellow: v("riso-yellow"),
          blue: v("riso-blue"),
          green: v("riso-green"),
          orange: v("riso-orange"),
        },
        alert: v("alert"),
        earth: {
          existing: {
            light: v("existing-light"),
            DEFAULT: v("existing"),
            dark: v("existing-dark"),
          },
          vegan: {
            light: v("free"),
            DEFAULT: v("free"),
            dark: v("free-soft"),
          },
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        serif: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-type)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        stamp: "4px 4px 0 0 rgb(var(--ink-shadow))",
        "stamp-sm": "3px 3px 0 0 rgb(var(--ink-shadow))",
      },
      animation: {
        "fade-in": "fadeIn 1.2s ease-out forwards",
        "fade-up": "fadeUp 1s ease-out forwards",
        "pulse-soft": "pulseSoft 4s ease-in-out infinite",
        float: "float 8s ease-in-out infinite",
        drift: "drift 18s ease-in-out infinite",
        "spin-slow": "spin 40s linear infinite",
        rotatephone: "rotatePhone 2.6s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.8" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        drift: {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(3%, -4%) scale(1.04)" },
          "66%": { transform: "translate(-3%, 3%) scale(0.97)" },
        },
        rotatePhone: {
          "0%, 15%": { transform: "rotate(0deg)" },
          "45%, 70%": { transform: "rotate(-90deg)" },
          "100%": { transform: "rotate(0deg)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
