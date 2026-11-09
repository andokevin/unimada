import { useState } from "react";
import { useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { PIECES_CANDIDATURE, useMesPieces } from "../../api/pieces";
import { useConcoursPublic, useVitrine } from "../../api/public";
import type { Candidature, ConcoursPublic } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { BoutonPayer } from "../../composants/BoutonPayer";
import { LienBouton } from "../../composants/Bouton";
import { LigneInfo } from "../../composants/Carte";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { DepotPieces } from "../../composants/DepotPieces";
import { Icone } from "../../composants/Icone";
import { FormulaireCandidature } from "../../composants/candidature/FormulaireCandidature";
import { Bloc, LienRetour, TexteMultiligne, TitreSection } from "../../composants/vitrine/Elements";
import { formaterAr, formaterDate, libelleNiveau } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC07 (+ UC21, UC08) — détail d'un concours, formulaire de candidature, pièces, puis paiement
export default function PageConcours() {
  const { slug = "", id = "" } = useParams();
  const { data: c, isPending, error, refetch } = useConcoursPublic(slug, id);
  const { data: vitrine } = useVitrine(slug);
  const [candidature, setCandidature] = useState<Candidature | null>(null);

  if (isPending) return <Chargement />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Ce concours est introuvable." />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <LienRetour vers={`/u/${slug}#concours`}>Tous les concours</LienRetour>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixe text-on-primary-fixed text-label-sm">
          <Icone nom="succes" taille={14} /> Session officielle {c.anneeUniversitaire}
        </span>
        <h1 className="text-headline-lg text-on-surface mt-2">{c.titre}</h1>
        <p className="text-body-md text-on-surface-variant font-medium">
          {vitrine?.universite.nom ?? slug.toUpperCase()} — {libelleNiveau(c.niveau)} · {c.parcours}
        </p>
      </div>

      {candidature ? (
        <SuiteCandidature slug={slug} concours={c} candidature={candidature} />
      ) : (
        <>
          <BandeauFrais frais={c.fraisConcours} />
          <Details c={c} />
          {c.inscriptionsOuvertes ? (
            <FormulaireCandidature slug={slug} concoursId={c.id} frais={c.fraisConcours} onDepose={(r) => { setCandidature(r.candidature); window.scrollTo({ top: 0 }); }} />
          ) : (
            <Alerte type="attention" titre="Les inscriptions à ce concours sont fermées">
              Période d'inscription : du {formaterDate(c.dateOuverture)} au {formaterDate(c.dateCloture)}.
            </Alerte>
          )}
        </>
      )}
    </div>
  );
}

function BandeauFrais({ frais }: { frais: number }) {
  return (
    <div className="rounded-xl bg-surface-high p-4 flex items-start gap-3">
      <span className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shrink-0"><Icone nom="paiement" /></span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-label-lg tnum">Frais de concours : {formaterAr(frais)}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-succes-fond text-succes text-label-sm font-bold">Sécurisé</span>
        </div>
        <p className="text-body-sm text-on-surface-variant mt-0.5">Règlement par Mobile Money après le dépôt du dossier (MVola, Orange Money, Airtel Money).</p>
      </div>
    </div>
  );
}

function Details({ c }: { c: ConcoursPublic }) {
  return (
    <Bloc>
      <TitreSection icone="calendrier" titre="Calendrier et conditions" />
      <LigneInfo libelle="Ouverture des inscriptions" valeur={formaterDate(c.dateOuverture)} />
      <LigneInfo libelle="Clôture des inscriptions" valeur={<span className="text-danger">{formaterDate(c.dateCloture)}</span>} />
      <LigneInfo libelle="Date de l'épreuve" valeur={formaterDate(c.dateEpreuve)} />
      <LigneInfo libelle="Nombre de places" valeur={c.nbPlaces} />
      <LigneInfo libelle="Mention · parcours" valeur={`${c.mention} · ${c.parcours}`} />
      <LigneInfo libelle="Frais d'inscription (si admis)" valeur={formaterAr(c.fraisInscription)} />
      <TexteMultiligne texte={c.description} className="text-body-md text-on-surface-variant mt-3" />
    </Bloc>
  );
}

function SuiteCandidature({ slug, concours, candidature }: { slug: string; concours: ConcoursPublic; candidature: Candidature }) {
  const { data: pieces } = useMesPieces();
  const manquantes = PIECES_CANDIDATURE.filter(
    (t) => !pieces?.some((p) => p.candidatureId === candidature.id && p.type === t && p.statut !== "REFUSEE"),
  ).length;

  return (
    <>
      <section className="bg-white rounded-xl border-2 border-succes shadow-carte overflow-hidden">
        <div className="bg-succes-fond text-succes px-4 py-3 flex items-center gap-2">
          <Icone nom="succes" taille={24} />
          <p className="text-headline-sm">Candidature enregistrée</p>
        </div>
        <div className="p-4 flex flex-col gap-1">
          <p className="text-body-sm text-on-surface-variant">Votre numéro de dossier</p>
          <p className="text-headline-lg text-primary tnum break-all">{candidature.numeroDossier}</p>
          <p className="text-body-sm text-on-surface-variant">
            Notez-le : il vous a aussi été envoyé par email. Votre dossier sera étudié une fois les frais payés.
          </p>
        </div>
      </section>

      <Bloc>
        <TitreSection icone="document" titre="Étape 2 · Pièces justificatives" />
        <DepotPieces cible={{ candidatureId: candidature.id }} types={PIECES_CANDIDATURE} />
      </Bloc>

      <Bloc className="flex flex-col gap-3">
        <TitreSection icone="paiement" titre="Étape 3 · Paiement des frais" />
        {manquantes > 0 && (
          <Alerte type="attention">
            Il manque encore {manquantes} pièce{manquantes > 1 ? "s" : ""}. Un dossier incomplet ne pourra pas être validé :
            vous pouvez payer maintenant et compléter plus tard depuis votre espace.
          </Alerte>
        )}
        <BoutonPayer cible={{ candidatureId: candidature.id }} montant={concours.fraisConcours} />
      </Bloc>

      <LienBouton to="/espace" variante="secondaire" icone="personne">Aller à mon espace</LienBouton>
      <p className="text-body-sm text-on-surface-variant text-center">
        Vous pourrez reprendre le dépôt des pièces et le paiement à tout moment depuis votre espace ({slug.toUpperCase()}).
      </p>
    </>
  );
}
