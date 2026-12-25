import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F5F1",
        paper2: "#EFECE6",
        ink: "#1C1B19",
        ink2: "#141311",
        graphite: "#6E6A64",
        graphite2: "#B5B1A9",
        faded: "#A6A29B",
        hairline: "#DCD7CE",
        hairline2: "#34322E",
        accent: "#6E2B26",
        accent2: "#8A6D3B",
        night: "#201F1C",
      },
      fontFamily: {
        serif: ['"PT Serif"', "Georgia", '"Times New Roman"', "serif"],
        sans: ['"PT Sans"', "system-ui", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
