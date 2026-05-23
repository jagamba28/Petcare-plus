import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0EA5E9", // Friendly Medical Blue (Sky 500)
        secondary: "#2DD4BF", // Soft Mint Green (Teal 400)
        accent: "#FBBF24", // Warm Sun (Amber 400)
        dark: "#0F172A", // Deep Charcoal (Slate 900)
        light: "#F0F9FF", // Sterile Sky (Sky 50)
        surface: "#FFFFFF", // Clean White
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'], // Clean, modern look
      },
      boxShadow: {
        'hospital': '0 10px 20px -5px rgba(14, 165, 233, 0.1), 0 4px 6px -2px rgba(14, 165, 233, 0.05)', // Animated 3D lift shadow
        'button-hospital': '0 4px 10px -2px rgba(14, 165, 233, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.4)', // Pulsing inner glow
      },
    },
  },
  plugins: [],
};
export default config;
