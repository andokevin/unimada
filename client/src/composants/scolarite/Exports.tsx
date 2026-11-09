import { useState } from "react";
import { messageErreur, qs, telecharger } from "../../api/client";
import type { Filtres } from "../../api/scolarite";
import { Bouton } from "../Bouton";

/** Boutons « Exporter Excel / CSV » : le fichier reprend les filtres en cours (UC15, RG20). */
export function BoutonsExport({ liste, filtres }: { liste: "candidats" | "etudiants"; filtres: Filtres }) {
  const [enCours, setEnCours] = useState<"xlsx" | "csv" | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  async function exporter(format: "xlsx" | "csv") {
    setEnCours(format);
    setErreur(null);
    try {
      await telecharger(`/gestion/listes/${liste}/export${qs({ ...filtres, format })}`, `${liste}.${format}`);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnCours(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap gap-2">
        <Bouton variante="secondaire" icone="telecharger" chargement={enCours === "xlsx"} disabled={!!enCours} onClick={() => exporter("xlsx")}>Exporter Excel</Bouton>
        <Bouton variante="secondaire" icone="telecharger" chargement={enCours === "csv"} disabled={!!enCours} onClick={() => exporter("csv")}>Exporter CSV</Bouton>
      </div>
      {erreur && <p role="alert" className="text-body-sm text-danger">{erreur}</p>}
    </div>
  );
}

/** Saisie de recherche différée (évite une requête à chaque frappe en 3G). */
export function useRechercheDifferee(delai = 400): [string, string, (v: string) => void] {
  const [saisie, setSaisie] = useState("");
  const [valeur, setValeur] = useState("");
  const [minuteur, setMinuteur] = useState<number | undefined>();
  function maj(v: string) {
    setSaisie(v);
    window.clearTimeout(minuteur);
    setMinuteur(window.setTimeout(() => setValeur(v.trim()), delai));
  }
  return [saisie, valeur, maj];
}
