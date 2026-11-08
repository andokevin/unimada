// Jetons repris du système de design Stitch « UniMada » (docs/design/.../unimada_design_system/DESIGN.md).
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1E3A8A", fonce: "#00236f", clair: "#EEF4FF", fixe: "#dce1ff" },
        "on-primary-fixed": "#00164e",
        surface: {
          DEFAULT: "#faf8ff",
          lowest: "#ffffff",
          low: "#f2f3ff",
          container: "#eaedff",
          high: "#e2e7ff",
          highest: "#dae2fd",
        },
        "on-surface": "#131b2e",
        "on-surface-variant": "#444651",
        outline: { DEFAULT: "#757682", variant: "#c5c5d3" },
        bordure: "#E2E8F0",
        succes: { DEFAULT: "#15803D", fond: "#DCFCE7", bord: "#BBF7D0", vif: "#006d30", conteneur: "#92f5a4" },
        alerte: { DEFAULT: "#B45309", fond: "#FEF3C7", bord: "#FDE68A" },
        danger: { DEFAULT: "#B91C1C", fond: "#FEE2E2", bord: "#FECACA" },
        mvola: "#FFCC00",
        orange: "#FF7900",
        airtel: "#ED1C24",
      },
      fontFamily: { sans: ["Inter", "system-ui", "Roboto", "Arial", "sans-serif"] },
      fontSize: {
        display: ["30px", { lineHeight: "36px", fontWeight: "700" }],
        "headline-lg": ["24px", { lineHeight: "32px", fontWeight: "700" }],
        "headline-md": ["20px", { lineHeight: "28px", fontWeight: "600" }],
        "headline-sm": ["18px", { lineHeight: "24px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "24px" }],
        "body-md": ["15px", { lineHeight: "22px" }],
        "body-sm": ["13px", { lineHeight: "18px" }],
        "label-lg": ["14px", { lineHeight: "20px", fontWeight: "600" }],
        "label-md": ["12px", { lineHeight: "16px", fontWeight: "600" }],
        "label-sm": ["11px", { lineHeight: "14px", fontWeight: "500" }],
      },
      boxShadow: { carte: "0 1px 2px rgba(15, 23, 42, 0.05)" },
      maxWidth: { flux: "768px" },
    },
  },
  plugins: [],
};
