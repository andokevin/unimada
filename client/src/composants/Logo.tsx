import { Link } from "react-router-dom";

/** Logo vectoriel léger (pas d'image) : pastille « U » + mot UniMada, avec sous-titre optionnel. */
export function Logo({ sousTitre, vers = "/", clair }: { sousTitre?: string; vers?: string; clair?: boolean }) {
  return (
    <Link to={vers} className="flex items-center gap-2 min-w-0">
      <span className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-lg shrink-0 ${clair ? "bg-white text-primary" : "bg-primary text-white"}`}>
        U
      </span>
      <span className="flex flex-col min-w-0 leading-tight">
        <span className={`text-label-sm font-bold uppercase tracking-wider ${clair ? "text-white" : "text-primary"}`}>UniMada</span>
        {sousTitre && <span className={`text-label-lg truncate ${clair ? "text-white/90" : "text-on-surface"}`}>{sousTitre}</span>}
      </span>
    </Link>
  );
}
