// Jetons du système de design « UniMada Institutional »
// (docs/design/stitch-desktop/stitch_university_directory_details_design/unimada_institutional_mobile/DESIGN.md).
// Aucune couleur codée en dur dans les composants : tout passe par ces jetons.
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Bleu nuit institutionnel : en-têtes, bandeaux, actions institutionnelles
        primary: {
          DEFAULT: "#000922",
          container: "#0f2042",
          "on-container": "#7988b0",
          fixe: "#d9e2ff",
          "fixe-dim": "#b6c6f1",
          "on-fixe": "#081a3c",
          inverse: "#b6c6f1",
          // alias historiques
          fonce: "#000922",
          clair: "#eff4ff",
        },
        // Bleu royal : actions principales, liens, onglet actif
        secondary: {
          DEFAULT: "#0051d5",
          container: "#316bf3",
          fixe: "#dbe1ff",
          "fixe-dim": "#b4c5ff",
          "on-fixe": "#00174b",
          fonce: "#003ea8",
        },
        // Émeraude : validations, paiements confirmés, documents authentiques
        tertiary: {
          DEFAULT: "#159b6e",
          fonce: "#047857", // texte vert lisible (contraste AA sur fond clair)
          container: "#002718",
          fixe: "#85f8c4",
          "fixe-dim": "#68dba9",
        },
        error: { DEFAULT: "#ba1a1a", container: "#ffdad6", "on-container": "#93000a" },
        surface: {
          DEFAULT: "#f8f9ff",
          dim: "#cbdbf5",
          lowest: "#ffffff",
          low: "#eff4ff",
          container: "#e5eeff",
          high: "#dce9ff",
          highest: "#d3e4fe",
          inverse: "#213145",
        },
        "on-surface": "#0b1c30",
        "on-surface-variant": "#45464e",
        "on-primary-fixed": "#081a3c",
        outline: { DEFAULT: "#75777f", variant: "#c5c6cf" },
        bordure: "#e2e8f0", // filets de séparation (hairline)
        // Statuts (alias sémantiques, conservés pour tous les écrans)
        succes: { DEFAULT: "#047857", fond: "#ecfdf5", bord: "#a7f3d0", vif: "#159b6e", conteneur: "#85f8c4" },
        alerte: { DEFAULT: "#b45309", fond: "#fef3c7", bord: "#fde68a" },
        danger: { DEFAULT: "#ba1a1a", fond: "#ffdad6", bord: "#ffb4ab" },
        // Couleurs de marque des opérateurs Mobile Money (réservées à leurs pastilles)
        mvola: "#ffcc00",
        orange: "#ff7900",
        airtel: "#ed1c24",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "Roboto", "Arial", "sans-serif"],
        titre: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      fontSize: {
        display: ["44px", { lineHeight: "52px", fontWeight: "800", letterSpacing: "-0.02em" }],
        "display-mobile": ["30px", { lineHeight: "36px", fontWeight: "800", letterSpacing: "-0.02em" }],
        "headline-lg": ["28px", { lineHeight: "36px", fontWeight: "700", letterSpacing: "-0.02em" }],
        "headline-lg-mobile": ["22px", { lineHeight: "28px", fontWeight: "700", letterSpacing: "-0.01em" }],
        "headline-md": ["20px", { lineHeight: "26px", fontWeight: "700" }],
        "headline-sm": ["16px", { lineHeight: "22px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "24px" }],
        "body-md": ["14px", { lineHeight: "20px" }],
        "body-sm": ["12px", { lineHeight: "16px" }],
        "label-lg": ["14px", { lineHeight: "20px", fontWeight: "600" }],
        "label-md": ["13px", { lineHeight: "18px", fontWeight: "600", letterSpacing: "0.01em" }],
        "label-sm": ["11px", { lineHeight: "14px", fontWeight: "700", letterSpacing: "0.04em" }],
      },
      borderRadius: { sm: "0.25rem", DEFAULT: "0.5rem", md: "0.75rem", lg: "0.5rem", xl: "1rem", "2xl": "1.5rem" },
      spacing: { gutter: "0.75rem", "gutter-tablet": "1rem", margin: "1rem", "margin-tablet": "1.5rem" },
      boxShadow: {
        carte: "0 1px 3px rgba(15, 32, 66, 0.05)",
        flottant: "0 4px 12px rgba(15, 32, 66, 0.08)",
        tiroir: "0 -4px 20px rgba(0, 0, 0, 0.12)",
      },
      maxWidth: { flux: "768px", page: "1440px" },
    },
  },
  plugins: [],
};
