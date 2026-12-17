import type { Config } from "tailwindcss";

const hsl = (v: string) => `hsl(var(${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1360px" },
    },
    extend: {
      colors: {
        background: hsl("--background"),
        foreground: hsl("--foreground"),
        card: { DEFAULT: hsl("--card"), foreground: hsl("--card-foreground") },
        popover: { DEFAULT: hsl("--popover"), foreground: hsl("--popover-foreground") },
        primary: { DEFAULT: hsl("--primary"), foreground: hsl("--primary-foreground") },
        secondary: { DEFAULT: hsl("--secondary"), foreground: hsl("--secondary-foreground") },
        muted: { DEFAULT: hsl("--muted"), foreground: hsl("--muted-foreground") },
        accent: { DEFAULT: hsl("--accent"), foreground: hsl("--accent-foreground") },
        destructive: { DEFAULT: hsl("--destructive"), foreground: hsl("--destructive-foreground") },
        border: hsl("--border"),
        input: hsl("--input"),
        ring: hsl("--ring"),
        ink: hsl("--ink"),
        gold: { DEFAULT: hsl("--gold"), light: hsl("--gold-light"), dark: hsl("--gold-dark") },
        whatsapp: "#25D366",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        arabic: ["var(--font-arabic)", "ui-sans-serif", "sans-serif"],
      },
      boxShadow: {
        card: "0 8px 30px rgba(0,0,0,.08)",
        elegant: "0 25px 80px -20px rgba(0,0,0,.15)",
        luxury: "0 20px 60px -15px hsl(var(--gold) / .35)",
        glow: "0 0 50px hsl(var(--gold) / .25)",
        float: "0 18px 40px -12px rgba(0,0,0,.45), 0 4px 12px -4px rgba(0,0,0,.25)",
      },
      backgroundImage: {
        "gradient-luxury": "linear-gradient(135deg, hsl(var(--gold)) 0%, hsl(var(--gold-dark)) 100%)",
        "gradient-premium":
          "linear-gradient(135deg, hsl(var(--gold)) 0%, hsl(var(--gold-light)) 50%, hsl(var(--gold)) 100%)",
        "gradient-dark": "linear-gradient(135deg, hsl(var(--ink)) 0%, hsl(30 5% 15%) 100%)",
        "gradient-hero": "linear-gradient(to bottom, rgba(0,0,0,.7), rgba(0,0,0,.55), rgba(0,0,0,.8))",
      },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-33.333%)" } },
        "fade-up": { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "none" } },
        "sheet-up": { from: { transform: "translateY(100%)" }, to: { transform: "translateY(0)" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        shine: { from: { backgroundPosition: "200% center" }, to: { backgroundPosition: "-200% center" } },
      },
      animation: {
        marquee: "marquee 35s linear infinite",
        "fade-up": "fade-up .7s cubic-bezier(.2,.7,.2,1) both",
        "sheet-up": "sheet-up 260ms cubic-bezier(0.32, 0.72, 0, 1)",
        "fade-in": "fade-in 200ms ease-out",
        shine: "shine 6s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
