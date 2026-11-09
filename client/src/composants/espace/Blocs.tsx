import type { ReactNode } from "react";
import type { CandidatureEspace, Dossier, InscriptionEspace } from "../../api/types";
import { formaterDate, libelleNiveau } from "../../utils/format";
import { BadgeStatut } from "../BadgeStatut";
import { LienBouton } from "../Bouton";
import { BoutonPayer } from "../BoutonPayer";
import { Icone, type NomIcone } from "../Icone";

/** En-tête d'une page de l'espace. */
export function TitreEspace({ titre, sousTitre, actions }: { titre: string; sousTitre?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-4 lg:mb-6">
      <div className="min-w-0">
        <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">{titre}</h1>
        {sousTitre && <p className="text-body-md text-on-surface-variant mt-1">{sousTitre}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function CarteBlanche({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 lg:p-5 ${className}`}>{children}</section>;
}

/** Carte profil : initiales, nom, matricule ou email, université. */
export function CarteProfil({ d, compacte }: { d: Dossier; compacte?: boolean }) {
  const u = d.utilisateur;
  const validee = d.inscriptions.find((i) => i.statut === "VALIDEE");
  return (
    <CarteBlanche className={`flex items-center gap-3 ${compacte ? "" : "lg:flex-col lg:items-start"}`}>
      <span className="w-12 h-12 rounded-full bg-primary-container text-white font-titre text-headline-sm flex items-center justify-center shrink-0" aria-hidden="true">
        {(u.prenom[0] ?? "") + (u.nom[0] ?? "")}
      </span>
      <div className="min-w-0">
        <p className="text-headline-sm text-primary-container truncate">{u.prenom} {u.nom}</p>
        <p className="text-body-sm text-on-surface-variant truncate tnum">{validee?.matricule ? `Matricule ${validee.matricule}` : u.email}</p>
        <span className="mt-1 inline-flex px-2 py-0.5 rounded-full bg-surface-container text-on-primary-fixed text-label-sm">
          {u.role === "ETUDIANT" ? "Étudiant" : "Candidat"}{d.universite ? ` · ${d.universite.sigle}` : ""}
        </span>
      </div>
    </CarteBlanche>
  );
}

/** Carte étudiant (inscription validée) sur fond bleu nuit. */
export function CarteEtudiant({ d, i }: { d: Dossier; i: InscriptionEspace }) {
  return (
    <section className="bg-primary-container text-white rounded-xl p-5 lg:p-6 flex flex-col gap-3 shadow-flottant">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-label-sm uppercase text-primary-fixe-dim">{d.universite?.sigle}</p>
          <p className="text-headline-md text-white">{d.universite?.nom}</p>
        </div>
        <Icone nom="diplome" taille={28} className="text-tertiary-fixe" />
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[["Parcours", `${libelleNiveau(i.niveau)} — ${i.parcours}`], ["Année universitaire", i.anneeUniversitaire], ["Matricule", i.matricule ?? "—"]].map(([l, v]) => (
          <div key={l} className="bg-white/10 rounded-lg p-3">
            <dt className="text-label-sm uppercase text-surface-high">{l}</dt>
            <dd className="font-titre text-headline-sm text-white tnum">{v}</dd>
          </div>
        ))}
      </dl>
      <span className="self-start inline-flex items-center gap-1.5 bg-succes-fond text-succes rounded-full px-2.5 py-1 text-label-md">
        <span className="w-1.5 h-1.5 rounded-full bg-tertiary" aria-hidden="true" /> Inscrit définitivement
      </span>
    </section>
  );
}

export function Indicateur({ icone, valeur, libelle }: { icone: NomIcone; valeur: ReactNode; libelle: string }) {
  return (
    <div className="bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 flex items-center gap-3">
      <span className="w-10 h-10 rounded-lg bg-surface-low text-secondary flex items-center justify-center shrink-0"><Icone nom={icone} /></span>
      <div className="min-w-0">
        <p className="font-titre text-headline-md text-primary-container tnum">{valeur}</p>
        <p className="text-body-sm text-on-surface-variant">{libelle}</p>
      </div>
    </div>
  );
}

/** Une candidature : statut, résultat et l'action attendue (payer, finaliser l'inscription…). */
export function CarteCandidature({ c, inscription }: { c: CandidatureEspace; inscription?: InscriptionEspace }) {
  const resultatsPublies = c.statutConcours === "RESULTATS_PUBLIES";
  // Avant publication, ADMIS / LISTE_ATTENTE / NON_ADMIS ne sont pas encore communiqués au candidat.
  const statutAffiche = !resultatsPublies && ["ADMIS", "LISTE_ATTENTE", "NON_ADMIS"].includes(c.statut) ? "VALIDEE" : c.statut;
  return (
    <CarteBlanche className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-headline-sm text-primary-container">{c.concours}</p>
          <p className="text-body-sm text-on-surface-variant tnum">Dossier {c.numeroDossier} · épreuve le {formaterDate(c.dateEpreuve)}</p>
        </div>
        <BadgeStatut statut={statutAffiche} />
      </div>
      {resultatsPublies && c.rang && ["ADMIS", "LISTE_ATTENTE"].includes(c.statut) && (
        <p className="inline-flex items-center gap-1.5 text-label-lg text-succes"><Icone nom="diplome" taille={18} /> Rang {c.rang}</p>
      )}
      {c.statut === "REJETEE" && c.motifRejet && <p className="text-body-sm text-danger bg-danger-fond rounded-lg p-2">Motif : {c.motifRejet}</p>}
      {c.statut === "EN_ATTENTE_PAIEMENT" && (
        <BoutonPayer cible={{ candidatureId: c.id }} montant={c.fraisConcours} libelle="Payer les frais de concours" />
      )}
      {c.statut === "ADMIS" && resultatsPublies && !inscription && (
        <LienBouton to={`/espace/candidatures/${c.id}/inscription`} variante="succes" taille="lg" pleineLargeur icone="personne">Finaliser mon inscription</LienBouton>
      )}
      {inscription?.statut === "EN_ATTENTE_PAIEMENT" && (
        <LienBouton to={`/espace/inscriptions/${inscription.id}`} variante="succes" taille="lg" pleineLargeur iconeApres="flecheDroite">Continuer mon inscription</LienBouton>
      )}
      {inscription?.statut === "VALIDEE" && (
        <p className="text-body-sm text-succes">Inscription validée · matricule <strong className="tnum">{inscription.matricule}</strong></p>
      )}
    </CarteBlanche>
  );
}
