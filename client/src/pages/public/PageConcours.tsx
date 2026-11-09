import { useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { LIBELLES_PIECES, PIECES_CANDIDATURE, useMesPieces } from "../../api/pieces";
import { useConcoursPublic, useVitrine } from "../../api/public";
import type { Candidature, ConcoursPublic } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { BoutonPayer } from "../../composants/BoutonPayer";
import { LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { DepotPieces } from "../../composants/DepotPieces";
import { Icone, type NomIcone } from "../../composants/Icone";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { FormulaireCandidature } from "../../composants/candidature/FormulaireCandidature";
import { Bloc, FilAriane, joursAvant, ModesPaiement, TexteMultiligne, TitreSection } from "../../composants/vitrine/Elements";
import { formaterAr, formaterDate, libelleNiveau } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC07 (+ UC21, UC08) — candidature à un concours : formulaire à gauche, récapitulatif du concours et des frais à droite
export default function PageConcours() {
  const { slug = "", id = "" } = useParams();
  const { data: c, isPending, error, refetch } = useConcoursPublic(slug, id);
  const { data: vitrine } = useVitrine(slug);
  const [candidature, setCandidature] = useState<Candidature | null>(null);

  if (isPending) return <Chargement pleinePage />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Ce concours est introuvable." />;
  if (error) return <Conteneur className="py-6"><ErreurChargement erreur={error} reessayer={refetch} /></Conteneur>;

  const universite = vitrine?.universite.nom ?? slug.toUpperCase();
  const etape = candidature ? 2 : 1;

  return (
    <Conteneur className="py-4 lg:py-6 flex flex-col gap-4 lg:gap-6">
      <FilAriane etapes={[
        { libelle: "Accueil", vers: "/" },
        { libelle: vitrine?.universite.sigle ?? slug.toUpperCase(), vers: `/u/${slug}` },
        { libelle: "Concours", vers: `/u/${slug}#concours` },
        { libelle: c.titre },
      ]} />
      <div className="flex flex-col gap-2">
        <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-surface-container text-on-primary-fixed text-label-sm">
          <Icone nom="succes" taille={14} /> Session {c.anneeUniversitaire}
        </span>
        <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">{c.titre}</h1>
        <p className="text-body-lg text-on-surface-variant">{universite} — {libelleNiveau(c.niveau)} · {c.parcours}</p>
      </div>

      <ProgressionCandidature etape={c.inscriptionsOuvertes ? etape : 0} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6 min-w-0">
          <BandeauFrais c={c} />
          {candidature ? (
            <SuiteCandidature slug={slug} concours={c} candidature={candidature} />
          ) : c.inscriptionsOuvertes ? (
            <Bloc>
              <TitreSection surtitre="Étape 1 sur 3" titre="Votre dossier de candidature" icone="personne" />
              <FormulaireCandidature slug={slug} concoursId={c.id} frais={c.fraisConcours}
                onDepose={(r) => { setCandidature(r.candidature); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
            </Bloc>
          ) : (
            <Alerte type="attention" titre="Les inscriptions à ce concours sont fermées">
              Période d'inscription : du {formaterDate(c.dateOuverture)} au {formaterDate(c.dateCloture)}.
            </Alerte>
          )}
        </div>
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[96px] flex flex-col gap-4" aria-label="Récapitulatif du concours">
          <Recapitulatif c={c} universite={universite} numeroDossier={candidature?.numeroDossier} />
          <PiecesAPreparer />
        </aside>
      </div>
    </Conteneur>
  );
}

/** Les 3 étapes du parcours de candidature (dossier → pièces → paiement). */
function ProgressionCandidature({ etape }: { etape: number }) {
  if (etape === 0) return null;
  const etapes: [string, NomIcone][] = [["Dossier", "personne"], ["Pièces justificatives", "document"], ["Paiement Mobile Money", "paiement"]];
  return (
    <ol className="grid grid-cols-3 gap-1 sm:gap-2 bg-surface-lowest border border-bordure rounded-xl p-1.5 sm:p-2 shadow-carte" aria-label="Étapes de la candidature">
      {etapes.map(([libelle, icone], i) => {
        const n = i + 1;
        const fait = n < etape || (etape === 2 && n === 1);
        const courant = etape === 2 ? n >= 2 : n === 1;
        return (
          <li key={libelle} aria-current={courant ? "step" : undefined}
            className={`flex items-center gap-2 rounded-lg px-2 py-2 sm:px-3 min-w-0 ${courant ? "bg-surface-low" : ""}`}>
            <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-label-md ${fait ? "bg-succes text-white" : courant ? "bg-secondary text-white" : "bg-surface-container text-on-surface-variant"}`}>
              {fait ? <Icone nom="coche" taille={16} /> : <Icone nom={icone} taille={16} />}
            </span>
            <span className="min-w-0">
              <span className="block text-label-sm uppercase text-on-surface-variant">Étape {n}</span>
              <span className={`block text-label-md truncate ${courant ? "text-primary-container" : "text-on-surface-variant"}`}>{libelle}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Rappel compact des frais (téléphone et tablette ; sur ordinateur, le récapitulatif est à droite). */
function BandeauFrais({ c }: { c: ConcoursPublic }) {
  const j = joursAvant(c.dateCloture);
  return (
    <div className="lg:hidden rounded-xl bg-primary-container text-white p-4 flex items-start gap-3">
      <span className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0"><Icone nom="paiement" /></span>
      <div className="flex-1 min-w-0">
        <p className="font-titre text-headline-sm tnum">Frais de concours : {formaterAr(c.fraisConcours)}</p>
        <p className="text-body-sm text-surface-high">Payés par Mobile Money après le dépôt du dossier · clôture le {formaterDate(c.dateCloture)}{j >= 0 ? ` (J-${j})` : ""}</p>
      </div>
    </div>
  );
}

function Ligne({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 border-b border-bordure last:border-0">
      <dt className="text-body-md text-on-surface-variant">{libelle}</dt>
      <dd className="text-body-md text-primary-container text-right tnum">{children}</dd>
    </div>
  );
}

function Recapitulatif({ c, universite, numeroDossier }: { c: ConcoursPublic; universite: string; numeroDossier?: string }) {
  const j = joursAvant(c.dateCloture);
  return (
    <section className="bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden" aria-labelledby="titre-recap">
      <div className="bg-primary-container text-white p-4 lg:p-5">
        <p className="text-label-sm uppercase text-primary-fixe-dim">Récapitulatif</p>
        <h2 id="titre-recap" className="text-headline-sm text-white mt-0.5">{c.titre}</h2>
        <p className="text-body-sm text-surface-high">{universite}</p>
      </div>
      <div className="p-4 lg:p-5 flex flex-col gap-4">
        {numeroDossier && (
          <div className="rounded-lg bg-succes-fond border border-succes-bord p-3">
            <p className="text-label-sm uppercase text-succes">N° de dossier</p>
            <p className="font-titre text-headline-sm text-primary-container tnum break-all">{numeroDossier}</p>
          </div>
        )}
        <dl>
          <Ligne libelle="Niveau · parcours">{libelleNiveau(c.niveau)} · {c.parcours}</Ligne>
          <Ligne libelle="Mention">{c.mention}</Ligne>
          <Ligne libelle="Inscriptions">du {formaterDate(c.dateOuverture, true)} au {formaterDate(c.dateCloture, true)}</Ligne>
          <Ligne libelle="Épreuve">{formaterDate(c.dateEpreuve)}</Ligne>
          <Ligne libelle="Places">{c.nbPlaces}</Ligne>
          <Ligne libelle="Frais d'inscription (si admis)">{formaterAr(c.fraisInscription)}</Ligne>
        </dl>
        <div className="flex items-end justify-between gap-3 rounded-lg bg-surface-low p-3">
          <div>
            <p className="text-label-sm uppercase text-on-surface-variant">Frais de concours</p>
            <p className="font-titre text-headline-lg text-primary-container tnum">{formaterAr(c.fraisConcours)}</p>
          </div>
          {j >= 0 && <span className="px-2.5 py-1 rounded-full bg-alerte-fond text-alerte text-label-sm">J-{j}</span>}
        </div>
        <ModesPaiement titre="Règlement par Mobile Money :" />
        <TexteMultiligne texte={c.description} className="text-body-sm text-on-surface-variant" />
        <p className="flex items-start gap-2 text-body-sm text-on-surface-variant">
          <Icone nom="cadenas" taille={16} className="text-tertiary-fonce mt-0.5" />
          Le montant est calculé par le serveur ; le paiement n'est validé qu'à la confirmation de l'opérateur.
        </p>
      </div>
    </section>
  );
}

function PiecesAPreparer() {
  return (
    <section className="bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 lg:p-5" aria-labelledby="titre-pieces">
      <h2 id="titre-pieces" className="text-headline-sm text-primary-container mb-2">Pièces à préparer</h2>
      <p className="text-body-sm text-on-surface-variant mb-3">PDF, JPG ou PNG, 5 Mo maximum par fichier.</p>
      <ul className="flex flex-col gap-2">
        {PIECES_CANDIDATURE.map((t) => (
          <li key={t} className="flex items-center gap-2 text-body-md text-primary-container">
            <Icone nom="document" taille={18} className="text-secondary" /> {LIBELLES_PIECES[t]}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SuiteCandidature({ slug, concours, candidature }: { slug: string; concours: ConcoursPublic; candidature: Candidature }) {
  const { data: pieces } = useMesPieces();
  const manquantes = PIECES_CANDIDATURE.filter(
    (t) => !pieces?.some((p) => p.candidatureId === candidature.id && p.type === t && p.statut !== "REFUSEE"),
  ).length;

  return (
    <>
      <section className="bg-surface-lowest rounded-xl border-2 border-succes shadow-carte overflow-hidden">
        <div className="bg-succes-fond text-succes px-4 py-3 flex items-center gap-2">
          <Icone nom="succes" taille={24} />
          <p className="text-headline-sm">Candidature enregistrée</p>
        </div>
        <div className="p-4 lg:p-5 flex flex-col gap-1">
          <p className="text-body-sm text-on-surface-variant">Votre numéro de dossier</p>
          <p className="font-titre text-headline-lg text-primary-container tnum break-all">{candidature.numeroDossier}</p>
          <p className="text-body-md text-on-surface-variant">
            Notez-le : il vous a aussi été envoyé par email. Votre dossier sera étudié une fois les frais payés.
          </p>
        </div>
      </section>

      <Bloc>
        <TitreSection surtitre="Étape 2 sur 3" titre="Pièces justificatives" icone="document" />
        <DepotPieces cible={{ candidatureId: candidature.id }} types={PIECES_CANDIDATURE} />
      </Bloc>

      <Bloc className="flex flex-col gap-3">
        <TitreSection surtitre="Étape 3 sur 3" titre="Paiement des frais de concours" icone="paiement" />
        {manquantes > 0 && (
          <Alerte type="attention">
            Il manque encore {manquantes} pièce{manquantes > 1 ? "s" : ""}. Un dossier incomplet ne pourra pas être validé :
            vous pouvez payer maintenant et compléter plus tard depuis votre espace.
          </Alerte>
        )}
        <BoutonPayer cible={{ candidatureId: candidature.id }} montant={concours.fraisConcours} />
      </Bloc>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <LienBouton to="/espace" variante="secondaire" icone="personne">Aller à mon espace</LienBouton>
        <p className="text-body-sm text-on-surface-variant">
          Vous pourrez reprendre le dépôt des pièces et le paiement à tout moment depuis votre espace ({slug.toUpperCase()}).
        </p>
      </div>
    </>
  );
}
