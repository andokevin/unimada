import { useDossier } from "../../api/espace";
import { PIECES_CANDIDATURE, PIECES_INSCRIPTION } from "../../api/pieces";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { DepotPieces } from "../../composants/DepotPieces";
import { CarteBlanche, TitreEspace } from "../../composants/espace/Blocs";
import { libelleNiveau } from "../../utils/format";

// UC21 — Mes pièces : une carte par dossier (candidatures puis inscriptions), statuts, motifs de refus, remplacement
export default function PageMesPieces() {
  const { data: d, isPending, error, refetch } = useDossier();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const candidatures = d.candidatures.filter((c) => ["EN_ATTENTE_PAIEMENT", "PAYEE"].includes(c.statut) || d.pieces.some((p) => p.candidatureId === c.id));
  const inscriptions = d.inscriptions;
  const vide = candidatures.length === 0 && inscriptions.length === 0;

  return (
    <>
      <TitreEspace titre="Mes pièces justificatives" sousTitre="PDF, JPG ou PNG, 5 Mo maximum. Une pièce refusée doit être déposée à nouveau." />
      {vide ? (
        <CarteBlanche><EtatVide icone="document" titre="Aucun dossier en cours">Vos pièces apparaîtront ici dès votre première candidature.</EtatVide></CarteBlanche>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          {candidatures.map((c) => (
            <CarteBlanche key={c.id}>
              <p className="text-label-sm uppercase text-secondary">Candidature · {c.numeroDossier}</p>
              <h2 className="text-headline-sm text-primary-container mb-3">{c.concours}</h2>
              <DepotPieces cible={{ candidatureId: c.id }} types={PIECES_CANDIDATURE} modifiable={["EN_ATTENTE_PAIEMENT", "PAYEE"].includes(c.statut)} />
            </CarteBlanche>
          ))}
          {inscriptions.map((i) => (
            <CarteBlanche key={i.id}>
              <p className="text-label-sm uppercase text-secondary">Inscription · {i.anneeUniversitaire}</p>
              <h2 className="text-headline-sm text-primary-container mb-3">{libelleNiveau(i.niveau)} — {i.parcours}</h2>
              <DepotPieces cible={{ inscriptionId: i.id }} types={PIECES_INSCRIPTION} modifiable={i.statut === "EN_ATTENTE_PAIEMENT"} />
            </CarteBlanche>
          ))}
        </div>
      )}
    </>
  );
}
