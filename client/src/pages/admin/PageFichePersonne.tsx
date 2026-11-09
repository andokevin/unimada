import { useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ErreurApi, messageErreur } from "../../api/client";
import { formaterTaille, LIBELLES_PIECES, ouvrirFichier } from "../../api/pieces";
import { useFichePersonne, type PieceFiche } from "../../api/personnes";
import { Alerte } from "../../composants/Alerte";
import { BadgeOperateur, BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone, type NomIcone } from "../../composants/Icone";
import { useAuth } from "../../contexte/Auth";
import { formaterAr, formaterDate, formaterDateHeure, libelleNiveau } from "../../utils/format";

const SECTIONS: [string, string][] = [
  ["identite", "Identité"], ["candidatures", "Candidatures"], ["inscription", "Inscription"],
  ["paiements", "Paiements"], ["documents", "Documents"],
];

// UC22 — fiche complète d'un candidat / étudiant : identité, candidatures et pièces, inscription, paiements, documents
export default function PageFichePersonne() {
  const { id = "" } = useParams();
  const { state } = useLocation();
  const { universite } = useAuth();
  const retour = (state as { depuis?: string } | null)?.depuis ?? "/admin/candidats";
  const { data: f, isPending, error, refetch } = useFichePersonne(id);
  const [erreurPiece, setErreurPiece] = useState<string | null>(null);

  if (isPending) return <Chargement />;
  if (error instanceof ErreurApi && error.statut === 404) {
    return <Alerte type="erreur" titre="Personne introuvable" action={<Link to={retour} className="underline">Retour à la liste</Link>}>Cette personne n'existe pas dans votre université.</Alerte>;
  }
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const p = f.personne;
  const voir = (piece: PieceFiche) => ouvrirFichier(piece.fichier.replace(/^\/api/, "")).catch((e) => setErreurPiece(messageErreur(e)));

  return (
    <div className="fiche-personne">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 mb-4">
        <Link to={retour} className="inline-flex items-center gap-1 min-h-[44px] text-label-lg text-secondary"><Icone nom="flecheGauche" taille={16} /> Retour à la liste</Link>
        <Bouton icone="imprimer" onClick={() => window.print()}>Imprimer la fiche</Bouton>
      </div>

      <p className="hidden print:block text-label-md uppercase tracking-wider text-on-surface-variant mb-2">{universite?.nom} — service de la scolarité</p>

      {/* Ordinateur : identité à gauche (collante), sections à droite */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(300px,360px)_minmax(0,1fr)] gap-6 items-start print:block">
        <aside className="xl:sticky xl:top-24 flex flex-col gap-4 print:mb-4" aria-label="Identité">
          <section id="identite" className="scroll-mt-24 bg-surface-lowest border border-bordure rounded-xl shadow-carte overflow-hidden print:shadow-none print:border-0">
            <div className="bg-primary-container text-white p-5 flex items-center gap-4 print:bg-surface-lowest print:text-on-surface print:p-0 print:mb-3">
              <span className="w-14 h-14 rounded-full bg-secondary text-white font-titre text-headline-md flex items-center justify-center shrink-0 print:hidden">
                {(p.prenom[0] ?? "") + (p.nom[0] ?? "")}
              </span>
              <div className="min-w-0">
                <h1 className="text-headline-md text-white print:text-on-surface">{p.nom} {p.prenom}</h1>
                <span className={`mt-1 inline-flex px-2.5 py-0.5 rounded-full text-label-sm ${p.role === "ETUDIANT" ? "bg-succes-fond text-succes" : "bg-surface-container text-on-primary-fixed"}`}>
                  {p.role === "ETUDIANT" ? "Étudiant" : "Candidat"}
                </span>
              </div>
            </div>
            <dl className="p-5 flex flex-col gap-3 print:p-0 print:grid print:grid-cols-3">
              <Info libelle="Date de naissance" valeur={formaterDate(p.dateNaissance)} />
              <Info libelle="Email" valeur={p.email} />
              <Info libelle="Téléphone" valeur={p.telephone} />
              <Info libelle="Compte créé le" valeur={formaterDate(p.creeLe)} />
              <Info libelle="Compte" valeur={p.actif ? "Actif" : "Désactivé"} />
            </dl>
            <p className="px-5 pb-5 text-body-sm text-on-surface-variant print:px-0">
              Fiche éditée le {formaterDateHeure(new Date().toISOString())} · consultation enregistrée au journal des accès.
            </p>
          </section>
          <nav className="no-print bg-surface-lowest border border-bordure rounded-xl shadow-carte p-2 flex xl:flex-col gap-1 overflow-x-auto" aria-label="Sections de la fiche">
            {SECTIONS.filter(([a]) => a !== "identite").map(([ancre, libelle]) => (
              <a key={ancre} href={`#${ancre}`} className="px-3 min-h-[44px] inline-flex items-center rounded-lg text-label-md text-primary-container whitespace-nowrap hover:bg-surface-low">{libelle}</a>
            ))}
          </nav>
        </aside>

      <div className="flex flex-col gap-4 min-w-0">
        {erreurPiece && <Alerte type="erreur">{erreurPiece}</Alerte>}

        <Section id="candidatures" icone="concours" titre={`Candidatures (${f.candidatures.length})`}>
          {f.candidatures.length === 0 ? <Vide /> : f.candidatures.map((c) => (
            <article key={c.id} className="saut-eviter border border-bordure rounded-lg p-3 mb-3 last:mb-0">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div>
                  <p className="text-label-lg">{c.concours}</p>
                  <p className="text-body-sm text-on-surface-variant tnum">Dossier {c.numeroDossier} · déposé le {formaterDate(c.deposeLe)} · bac {c.serieBac} {c.anneeBac}</p>
                </div>
                <BadgeStatut statut={c.statut} />
              </div>
              <Grille>
                <Info libelle="Note" valeur={c.note ? `${Number(c.note).toLocaleString("fr-FR")} / 20` : "—"} />
                <Info libelle="Rang" valeur={c.rang ?? "—"} />
                {c.motifRejet && <Info libelle="Motif du rejet" valeur={c.motifRejet} />}
              </Grille>
              <ListePieces pieces={c.pieces} voir={voir} />
            </article>
          ))}
        </Section>

        <Section id="inscription" icone="diplome" titre="Inscription">
          {f.inscriptions.length === 0 ? <Vide texte="Aucune inscription administrative." /> : f.inscriptions.map((i) => (
            <article key={i.id} className="saut-eviter border border-bordure rounded-lg p-3 mb-3 last:mb-0">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <p className="text-label-lg">{libelleNiveau(i.niveau)} — {i.parcours} · {i.anneeUniversitaire}</p>
                <BadgeStatut statut={i.statut} />
              </div>
              <Grille>
                <Info libelle="Matricule" valeur={i.matricule ?? "attribué au paiement"} />
                <Info libelle="Sexe" valeur={i.sexe === "M" ? "Masculin" : "Féminin"} />
                <Info libelle="Lieu de naissance" valeur={i.lieuNaissance} />
                <Info libelle="Nationalité" valeur={i.nationalite} />
                <Info libelle="Nom du père" valeur={i.nomPere} />
                <Info libelle="Nom de la mère" valeur={i.nomMere} />
                <Info libelle="Établissement d'origine" valeur={i.etablissementOrigine} />
                <Info libelle="Adresse" valeur={i.adresse} />
                <Info libelle="Personne à contacter" valeur={i.contactUrgence} />
                <Info libelle="Validée le" valeur={formaterDate(i.valideeLe)} />
              </Grille>
              <ListePieces pieces={i.pieces} voir={voir} />
            </article>
          ))}
        </Section>

        <Section id="paiements" icone="paiement" titre={`Paiements (${f.paiements.length})`}>
          {f.paiements.length === 0 ? <Vide /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-body-sm">
                <thead><tr className="border-b border-bordure text-left text-label-md text-on-surface-variant">
                  <th className="py-2 pr-2">Date</th><th className="py-2 pr-2">Objet</th><th className="py-2 pr-2 text-right">Montant</th>
                  <th className="py-2 pr-2">Opérateur</th><th className="py-2 pr-2">Statut</th><th className="py-2">Réf. Papi</th>
                </tr></thead>
                <tbody>
                  {f.paiements.map((pa) => (
                    <tr key={pa.id} className={`border-b border-bordure last:border-0 ${pa.statut === "ANOMALIE" ? "bg-danger-fond" : ""}`}>
                      <td className="py-2 pr-2 tnum whitespace-nowrap">{formaterDateHeure(pa.confirmeLe ?? pa.creeLe)}</td>
                      <td className="py-2 pr-2">{pa.objet === "FRAIS_CONCOURS" ? "Concours" : "Inscription"}</td>
                      <td className="py-2 pr-2 text-right tnum whitespace-nowrap">{formaterAr(pa.montant)}</td>
                      <td className="py-2 pr-2">{pa.methode ? <BadgeOperateur methode={pa.methode} /> : "—"}</td>
                      <td className="py-2 pr-2"><BadgeStatut statut={pa.statut} />{pa.erreur && pa.statut !== "REUSSI" && <span className="block text-danger">{pa.erreur}</span>}</td>
                      <td className="py-2 tnum break-all">{pa.referenceExterne ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section id="documents" icone="document" titre={`Documents émis (${f.documents.length})`}>
          {f.documents.length === 0 ? <Vide /> : (
            <ul className="divide-y divide-bordure">
              {f.documents.map((d) => (
                <li key={d.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="text-label-lg block">{d.type === "RECU" ? "Reçu de paiement" : "Certificat de scolarité"}</span>
                    <span className="text-body-sm text-on-surface-variant tnum">{d.numero} · émis le {formaterDate(d.emisLe)}</span>
                  </span>
                  <a href={`/verifier/${d.codeVerification}`} target="_blank" rel="noopener noreferrer" className="text-label-md text-secondary tnum tracking-widest">Code {d.codeVerification}</a>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      </div>
    </div>
  );
}

function Section({ id, icone, titre, children }: { id: string; icone: NomIcone; titre: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 bg-surface-lowest border border-bordure rounded-xl shadow-carte p-4 lg:p-5 print:shadow-none print:border-0 print:p-0">
      <h2 className="flex items-center gap-2 text-headline-sm text-primary-container mb-3 print:border-b print:border-outline print:pb-1"><Icone nom={icone} className="text-secondary" />{titre}</h2>
      {children}
    </section>
  );
}

function Grille({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 gap-x-4 gap-y-2">{children}</dl>;
}

function Info({ libelle, valeur }: { libelle: string; valeur: ReactNode }) {
  return (
    <div>
      <dt className="text-label-sm uppercase tracking-wider text-on-surface-variant">{libelle}</dt>
      <dd className="text-body-md break-words">{valeur || "—"}</dd>
    </div>
  );
}

function Vide({ texte = "Aucun élément." }: { texte?: string }) {
  return <p className="text-body-sm text-on-surface-variant">{texte}</p>;
}

function ListePieces({ pieces, voir }: { pieces: PieceFiche[]; voir: (p: PieceFiche) => void }) {
  if (pieces.length === 0) return <p className="text-body-sm text-on-surface-variant mt-2">Aucune pièce déposée.</p>;
  return (
    <div className="mt-3">
      <p className="text-label-md text-on-surface-variant mb-1">Pièces justificatives</p>
      <ul className="flex flex-col gap-1">
        {pieces.map((pi) => (
          <li key={pi.id} className="flex flex-wrap items-center justify-between gap-2 py-1 border-b border-bordure last:border-0">
            <span className="min-w-0">
              <span className="text-body-md">{LIBELLES_PIECES[pi.type]}</span>
              <span className="block text-body-sm text-on-surface-variant">{pi.nomFichier} · {formaterTaille(pi.taille)} · {formaterDate(pi.deposeLe)}</span>
              {pi.statut === "REFUSEE" && pi.motifRefus && <span className="block text-body-sm text-danger">Motif du refus : {pi.motifRefus}</span>}
            </span>
            <span className="flex items-center gap-2">
              <BadgeStatut statut={pi.statut} />
              <button type="button" onClick={() => voir(pi)} className="no-print text-label-md text-secondary min-h-[36px] px-2">Aperçu</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
