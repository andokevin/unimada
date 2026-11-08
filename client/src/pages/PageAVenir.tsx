import { EtatVide } from "../composants/Chargement";

/** Emplacement provisoire des écrans livrés dans les issues suivantes (F2 à F8). */
export default function PageAVenir() {
  return (
    <div className="max-w-flux mx-auto px-4 py-10">
      <EtatVide icone="info" titre="Page en cours de réalisation">
        Cet écran sera disponible dans une prochaine version.
      </EtatVide>
    </div>
  );
}
