import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.join(__dirname, "index.html"),
    path.join(__dirname, "src/**/*.{js,jsx}"),
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "#FAF9FC",
        surface: "#FFFFFF",
        sidebar: "#F4F2F9",
        hairline: "#E7E3F0",
        ink: "#161426",
        "ink-muted": "#4C4962",
        "ink-subtle": "#6E6A85",
        accent: "#6D28D9",
        "accent-hover": "#5B21B6",
        "accent-soft": "#F3EFFE",
        indigoBrand: "#4F46E5",
        cyanBrand: "#0891B2",
        coral: "#E07A5F",
        roseBrand: "#EC4899",
        amberbrand: "#D97706",
      },
      boxShadow: {
        soft: "0 10px 30px -12px rgba(79, 70, 229, 0.14), 0 4px 12px -4px rgba(22, 20, 38, 0.06)",
        card: "0 1px 2px rgba(22, 20, 38, 0.04)",
      },
    },
  },
  plugins: [],
};
