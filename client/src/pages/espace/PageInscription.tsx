import { Link, useParams } from "react-router-dom";
import { piecesInscriptionManquantes, useDossier } from "../../api/espace";
import { LIBELLES_PIECES, PIECES_INSCRIPTION, useMesPieces } from "../../api/pieces";
import { Alerte } from "../../composants/Alerte";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { BoutonPayer } from "../../composants/BoutonPayer";
import { LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { DepotPieces } from "../../composants/DepotPieces";
import { Bloc, LienRetour, TitreSection } from "../../composants/vitrine/Elements";
import { libelleNiveau } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC11 (étapes 3 à 5) — fiche imprimable, pièces d'inscription, paiement des frais d'inscription
export default function PageInscription() {
  const { id = "" } = useParams();
  const { data, isPending, error, refetch } = useDossier();
  const { data: pieces } = useMesPieces();

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;
  const i = data.inscriptions.find((x) => x.id === id);
  if (!i) return <PageIntrouvable message="Inscription introuvable." />;
  const c = data.candidatures.find((x) => x.id === i.candidatureId);
  const manquantes = piecesInscriptionManquantes(pieces, i.id);
  const enAttente = i.statut === "EN_ATTENTE_PAIEMENT";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <LienRetour vers="/espace">Mon espace</LienRetour>
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-headline-lg">Mon inscription</h1>
          <BadgeStatut statut={i.statut} />
        </div>
        <p className="text-body-md text-on-surface-variant">{libelleNiveau(i.niveau)} — {i.parcours} · {i.anneeUniversitaire}</p>
      </div>

      {i.statut === "VALIDEE" && (
        <Alerte type="succes" titre="Inscription validée">
          Votre matricule : <strong className="tnum">{i.matricule}</strong>. Votre certificat de scolarité est disponible dans <Link to="/espace" className="underline">votre espace</Link>.
        </Alerte>
      )}

      <Bloc className="flex flex-col gap-2">
        <TitreSection icone="imprimer" titre="1. Imprimer et signer la fiche" />
        <p className="text-body-md text-on-surface-variant">Imprimez votre fiche d'inscription, signez-la, puis photographiez-la ou scannez-la.</p>
        <LienBouton to={`/espace/inscriptions/${i.id}/fiche`} variante="secondaire" icone="imprimer">Ouvrir la fiche imprimable</LienBouton>
      </Bloc>

      <Bloc>
        <TitreSection icone="document" titre="2. Déposer les pièces" />
        <DepotPieces cible={{ inscriptionId: i.id }} types={PIECES_INSCRIPTION} modifiable={enAttente} />
      </Bloc>

      {enAttente && (
        <Bloc className="flex flex-col gap-3">
          <TitreSection icone="paiement" titre="3. Payer les frais d'inscription" />
          <BoutonPayer
            cible={{ inscriptionId: i.id }}
            montant={c?.fraisInscription}
            libelle="Payer l'inscription"
            disabled={manquantes.length > 0}
            raison={manquantes.length > 0 ? `À déposer d'abord : ${manquantes.map((t) => LIBELLES_PIECES[t].toLowerCase()).join(" et ")}.` : undefined}
          />
          <p className="text-body-sm text-on-surface-variant">Votre matricule et votre certificat de scolarité seront délivrés dès la confirmation du paiement.</p>
        </Bloc>
      )}
    </div>
  );
}
