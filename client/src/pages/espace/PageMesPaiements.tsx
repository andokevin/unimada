import { useDossier } from "../../api/espace";
import { BadgeOperateur, BadgeStatut } from "../../composants/BadgeStatut";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { CarteBlanche, Indicateur, TitreEspace } from "../../composants/espace/Blocs";
import { Tableau } from "../../composants/Tableau";
import { formaterAr, formaterDateHeure } from "../../utils/format";

// UC12 — historique des paiements (tableau sur ordinateur, cartes sur téléphone)
export default function PageMesPaiements() {
  const { data: d, isPending, error, refetch } = useDossier();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const total = d.paiements.filter((p) => p.statut === "REUSSI").reduce((s, p) => s + p.montant, 0);
  return (
    <>
      <TitreEspace titre="Mes paiements" sousTitre="Frais de concours et d'inscription réglés par Mobile Money." />
      <div className="grid grid-cols-2 gap-3 mb-4 max-w-xl">
        <Indicateur icone="paiement" valeur={formaterAr(total)} libelle="Total payé" />
        <Indicateur icone="succes" valeur={d.paiements.filter((p) => p.statut === "REUSSI").length} libelle="Paiements confirmés" />
      </div>
      <CarteBlanche className="!p-0 overflow-hidden">
        <Tableau
          lignes={d.paiements}
          cleLigne={(p) => p.id}
          vide="Aucun paiement pour le moment"
          colonnes={[
            { cle: "date", titre: "Date", rendu: (p) => <span className="tnum">{formaterDateHeure(p.confirmeLe ?? p.creeLe)}</span> },
            { cle: "objet", titre: "Objet", rendu: (p) => (p.objet === "FRAIS_CONCOURS" ? "Frais de concours" : "Frais d'inscription") },
            { cle: "operateur", titre: "Opérateur", rendu: (p) => (p.methode ? <BadgeOperateur methode={p.methode} /> : "—") },
            { cle: "montant", titre: "Montant", alignement: "droite", rendu: (p) => <span className="font-titre font-bold text-primary-container tnum">{formaterAr(p.montant)}</span> },
            { cle: "statut", titre: "Statut", rendu: (p) => <BadgeStatut statut={p.statut} /> },
          ]}
        />
      </CarteBlanche>
    </>
  );
}
