import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    navy: "#05121D",
                    surface: "#0a1f2e",
                    elevated: "#0f2838",
                    border: "#1e4a63",
                    orange: "#F5A623",
                    "orange-hover": "#ffb83d",
                    muted: "#8ba3b5",
                    cream: "#e8e4dc",
                },
            },
            fontFamily: {
                sans: [
                    "var(--font-montserrat)",
                    "var(--font-armenian)",
                    "system-ui",
                    "sans-serif",
                ],
            },
            boxShadow: {
                brand: "0 4px 24px rgba(0, 0, 0, 0.35)",
                glow: "0 0 32px rgba(245, 166, 35, 0.15)",
            },
            backgroundImage: {
                "hero-slant":
                    "linear-gradient(165deg, #0a1f2e 0%, #05121D 45%, #071a28 100%)",
                "orange-glow": "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(245, 166, 35, 0.12), transparent)",
            },
        },
    },
    plugins: [],
};

export default config;
