// Icônes SVG en ligne (traits 2px) : remplacent la police Material Symbols des maquettes, trop lourde en 3G.
const CHEMINS = {
  personne: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  deconnexion: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  menu: "M4 6h16M4 12h16M4 18h16",
  fermer: "M6 6l12 12M18 6 6 18",
  coche: "M5 12.5l4.5 4.5L19 7",
  flecheDroite: "M5 12h14M13 6l6 6-6 6",
  flecheGauche: "M19 12H5M11 6l-6 6 6 6",
  chevronBas: "M6 9l6 6 6-6",
  tableauDeBord: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
  concours: "M4 5h16v14H4zM8 9h8M8 13h5",
  personnes: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3 6",
  diplome: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5",
  paiement: "M3 6h18v12H3zM3 10h18M7 15h3",
  annonce: "M4 10v4h3l6 4V6L7 10zM17 9a4 4 0 0 1 0 6",
  aide: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01",
  question: "M4 5h16v11H9l-5 4zM9 9h6M9 12h4",
  email: "M3 6h18v12H3zM3 7l9 6 9-6",
  parametres: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12l2-1-2-4-2 .5-1.5-1L15 4h-6l-.5 2.5-1.5 1L5 7l-2 4 2 1v0l-2 1 2 4 2-.5 1.5 1L9 20h6l.5-2.5 1.5-1 2 .5 2-4z",
  batiment: "M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-6 10 6z",
  oeil: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  oeilBarre: "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v6M12 7.5v.01",
  attention: "M12 3 2 20h20zM12 10v4M12 17v.01",
  erreur: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6",
  succes: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l3 3 5-6",
  cadenas: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  telecharger: "M12 4v11M7 10l5 5 5-5M5 20h14",
  televerser: "M12 20V9M7 14l5-5 5 5M5 4h14",
  document: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  imprimer: "M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z",
  recherche: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4",
  plus: "M12 5v14M5 12h14",
  epingle: "M9 4h6l-1 6 3 3H7l3-3zM12 13v8",
  calendrier: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4",
  partager: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  filtre:"M4 6h16M7 12h10M10 18h4",
  chevronDroite: "M9 6l6 6-6 6",
  bouclier: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z",
  actualiser:"M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7",
  telephone:"M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  lieu:"M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  web: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z",
} as const;

export type NomIcone = keyof typeof CHEMINS;

export function Icone({ nom, taille = 20, className = "" }: { nom: NomIcone; taille?: number; className?: string }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={CHEMINS[nom]} />
    </svg>
  );
}
