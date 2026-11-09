import { useNavigate } from "react-router-dom";
import { useDossier } from "../../api/espace";
import { PIECES_CANDIDATURE } from "../../api/pieces";
import type { CandidatureEspace, Dossier, InscriptionEspace } from "../../api/types";
import { BadgeOperateur, BadgeStatut } from "../../composants/BadgeStatut";
import { BoutonPayer } from "../../composants/BoutonPayer";
import { Bouton, LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { DepotPieces } from "../../composants/DepotPieces";
import { Icone } from "../../composants/Icone";
import { Bloc, TexteMultiligne, TitreSection } from "../../composants/vitrine/Elements";
import { useAuth } from "../../contexte/Auth";
import { formaterAr, formaterDate, libelleNiveau, libelleTypePublication } from "../../utils/format";

// UC12 — Consulter son dossier et ses paiements (+ UC08 en extension, UC11, UC21)
export default function PageEspace() {
  const { data, isPending, error, refetch } = useDossier();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const validee = data.inscriptions.find((i) => i.statut === "VALIDEE");
  return (
    <div className="flex flex-col gap-4">
      <Profil d={data} matricule={validee?.matricule ?? null} />
      {validee && <CarteEtudiant d={data} i={validee} />}
      {data.publications.length > 0 && <Communications d={data} />}
      <Candidatures d={data} />
      <MesPieces d={data} />
      <Documents d={data} />
      <Paiements d={data} />
    </div>
  );
}

function Profil({ d, matricule }: { d: Dossier; matricule: string | null }) {
  const { deconnecter } = useAuth();
  const naviguer = useNavigate();
  const u = d.utilisateur;
  return (
    <Bloc className="flex items-center gap-3">
      <span className="w-14 h-14 rounded-full bg-primary-fixe text-primary text-headline-sm flex items-center justify-center shrink-0">
        {(u.prenom[0] ?? "") + (u.nom[0] ?? "")}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-headline-sm truncate">{u.nom} {u.prenom}</p>
        <p className="text-body-sm text-on-surface-variant tnum truncate">
          {matricule ? <>Matricule : <strong>{matricule}</strong></> : u.email}
        </p>
      </div>
      <Bouton variante="fantome" taille="sm" icone="deconnexion" onClick={() => { deconnecter(); naviguer("/connexion"); }} aria-label="Se déconnecter">
        <span className="hidden sm:inline">Déconnexion</span>
      </Bouton>
    </Bloc>
  );
}

function CarteEtudiant({ d, i }: { d: Dossier; i: InscriptionEspace }) {
  return (
    <section className="bg-primary text-white rounded-xl p-4 flex flex-col gap-2">
      <p className="text-label-sm uppercase tracking-wider text-white/80 font-bold">{d.universite?.sigle}</p>
      <p className="text-headline-md">{d.universite?.nom}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body-md">
        <dt className="text-white/75">Parcours</dt><dd className="text-right font-semibold">{libelleNiveau(i.niveau)} — {i.parcours}</dd>
        <dt className="text-white/75">Année universitaire</dt><dd className="text-right font-semibold tnum">{i.anneeUniversitaire}</dd>
        <dt className="text-white/75">Matricule</dt><dd className="text-right font-semibold tnum">{i.matricule}</dd>
      </dl>
      <span className="self-start inline-flex items-center gap-1.5 bg-succes-fond text-succes rounded-full px-2.5 py-1 text-label-md">
        <span className="w-1.5 h-1.5 rounded-full bg-succes" /> Inscrit définitivement
      </span>
    </section>
  );
}

function Communications({ d }: { d: Dossier }) {
  return (
    <Bloc className="bg-surface-low">
      <TitreSection icone="annonce" titre="Communications" />
      <div className="flex flex-col gap-2">
        {d.publications.map((p) => (
          <details key={p.id} className="bg-white rounded-lg border border-bordure p-3">
            <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2 text-label-sm text-succes">
                {p.epinglee && <Icone nom="epingle" taille={12} />}{libelleTypePublication(p.type)} · {formaterDate(p.publieeLe)}
              </span>
              <span className="block text-label-lg text-on-surface mt-0.5">{p.titre}</span>
            </summary>
            <TexteMultiligne texte={p.contenu} className="text-body-md text-on-surface-variant mt-2" />
          </details>
        ))}
      </div>
    </Bloc>
  );
}

function Candidatures({ d }: { d: Dossier }) {
  return (
    <section className="flex flex-col gap-2">
      <TitreSection icone="concours" titre="Candidatures & résultats" />
      {d.candidatures.length === 0 && (
        <Bloc>
          <EtatVide icone="concours" titre="Aucune candidature">
            {d.universite && <LienBouton to={`/u/${d.universite.slug}#concours`} variante="secondaire" taille="sm">Voir les concours ouverts</LienBouton>}
          </EtatVide>
        </Bloc>
      )}
      {d.candidatures.map((c) => <CarteCandidature key={c.id} c={c} inscription={d.inscriptions.find((i) => i.candidatureId === c.id)} />)}
    </section>
  );
}

function CarteCandidature({ c, inscription }: { c: CandidatureEspace; inscription?: InscriptionEspace }) {
  const resultatsPublies = c.statutConcours === "RESULTATS_PUBLIES";
  // Avant publication, ADMIS / LISTE_ATTENTE / NON_ADMIS ne sont pas encore communiqués au candidat.
  const statutAffiche = !resultatsPublies && ["ADMIS", "LISTE_ATTENTE", "NON_ADMIS"].includes(c.statut) ? "VALIDEE" : c.statut;
  return (
    <Bloc className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-label-lg text-on-surface">{c.concours}</p>
          <p className="text-body-sm text-on-surface-variant tnum">Dossier {c.numeroDossier} · épreuve le {formaterDate(c.dateEpreuve)}</p>
        </div>
        <BadgeStatut statut={statutAffiche} />
      </div>
      {resultatsPublies && c.rang && ["ADMIS", "LISTE_ATTENTE"].includes(c.statut) && (
        <p className="text-label-lg text-succes inline-flex items-center gap-1.5"><Icone nom="diplome" taille={18} /> Rang {c.rang}</p>
      )}
      {c.statut === "REJETEE" && c.motifRejet && <p className="text-body-sm text-danger bg-danger-fond rounded p-2">Motif : {c.motifRejet}</p>}

      {c.statut === "EN_ATTENTE_PAIEMENT" && (
        <BoutonPayer cible={{ candidatureId: c.id }} montant={c.fraisConcours} libelle="Payer les frais de concours" />
      )}
      {c.statut === "ADMIS" && resultatsPublies && !inscription && (
        <LienBouton to={`/espace/candidatures/${c.id}/inscription`} variante="succes" taille="lg" pleineLargeur icone="personne">
          Finaliser mon inscription
        </LienBouton>
      )}
      {inscription?.statut === "EN_ATTENTE_PAIEMENT" && (
        <LienBouton to={`/espace/inscriptions/${inscription.id}`} variante="succes" taille="lg" pleineLargeur iconeApres="flecheDroite">
          Continuer mon inscription
        </LienBouton>
      )}
      {inscription?.statut === "VALIDEE" && (
        <p className="text-body-sm text-succes">Inscription validée · matricule <strong className="tnum">{inscription.matricule}</strong></p>
      )}
    </Bloc>
  );
}

function MesPieces({ d }: { d: Dossier }) {
  const enCours = d.candidatures.filter((c) => ["EN_ATTENTE_PAIEMENT", "PAYEE"].includes(c.statut) || d.pieces.some((p) => p.candidatureId === c.id));
  if (enCours.length === 0) return null;
  return (
    <section id="pieces" className="flex flex-col gap-2 scroll-mt-20">
      <TitreSection icone="document" titre="Mes pièces" />
      {enCours.map((c) => (
        <Bloc key={c.id}>
          <p className="text-label-lg mb-2">{c.concours} <span className="text-body-sm text-on-surface-variant tnum">· {c.numeroDossier}</span></p>
          <DepotPieces cible={{ candidatureId: c.id }} types={PIECES_CANDIDATURE} modifiable={["EN_ATTENTE_PAIEMENT", "PAYEE"].includes(c.statut)} />
        </Bloc>
      ))}
    </section>
  );
}

function Documents({ d }: { d: Dossier }) {
  return (
    <section className="flex flex-col gap-2">
      <TitreSection icone="document" titre="Mes documents officiels" />
      <Bloc>
        {d.documents.length === 0 ? (
          <EtatVide icone="document" titre="Aucun document pour l'instant">Vos reçus et votre certificat de scolarité apparaîtront ici après paiement.</EtatVide>
        ) : (
          <ul className="divide-y divide-bordure -m-4">
            {d.documents.map((doc) => (
              <li key={doc.id} className="flex items-center gap-3 p-4">
                <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${doc.type === "CERTIFICAT_SCOLARITE" ? "bg-primary text-white" : "bg-surface-container text-primary"}`}>
                  <Icone nom={doc.type === "CERTIFICAT_SCOLARITE" ? "diplome" : "document"} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-label-lg truncate">{doc.type === "RECU" ? "Reçu de paiement" : "Certificat de scolarité"}</p>
                  <p className="text-body-sm text-on-surface-variant tnum truncate">{doc.numero} · {formaterDate(doc.emisLe)}</p>
                </div>
                <LienBouton to={`/espace/documents/${doc.id}`} taille="sm" variante={doc.type === "CERTIFICAT_SCOLARITE" ? "primaire" : "secondaire"} icone="imprimer">Ouvrir</LienBouton>
              </li>
            ))}
          </ul>
        )}
      </Bloc>
    </section>
  );
}

function Paiements({ d }: { d: Dossier }) {
  if (d.paiements.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <TitreSection icone="paiement" titre="Historique des paiements" />
      {d.paiements.map((p) => (
        <Bloc key={p.id} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <BadgeOperateur methode={p.methode} />
            <BadgeStatut statut={p.statut} />
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-label-lg">{p.objet === "FRAIS_CONCOURS" ? "Frais de concours" : "Frais d'inscription"}</p>
              <p className="text-body-sm text-on-surface-variant">{formaterDate(p.confirmeLe ?? p.creeLe)}</p>
            </div>
            <p className="text-headline-sm text-primary tnum whitespace-nowrap">{formaterAr(p.montant)}</p>
          </div>
        </Bloc>
      ))}
    </section>
  );
}
