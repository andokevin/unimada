import { Link } from "react-router-dom";
import { Icone } from "./Icone";

/** Logo vectoriel léger (pas d'image) : pastille bleu nuit + « UniMada » et sous-titre. */
export function Logo({ sousTitre = "Universités de Madagascar", vers = "/", clair }: { sousTitre?: string; vers?: string; clair?: boolean }) {
  return (
    <Link to={vers} className="flex items-center gap-2.5 min-w-0 min-h-[44px]" aria-label="UniMada — accueil">
      <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${clair ? "bg-surface-lowest text-primary-container" : "bg-primary-container text-white"}`}>
        <Icone nom="diplome" taille={22} />
      </span>
      <span className="flex flex-col min-w-0 leading-tight">
        <span className={`font-titre text-headline-sm font-bold ${clair ? "text-white" : "text-primary-container"}`}>UniMada</span>
        {sousTitre && <span className={`text-label-sm uppercase truncate ${clair ? "text-white/80" : "text-on-surface-variant"}`}>{sousTitre}</span>}
      </span>
    </Link>
  );
}
