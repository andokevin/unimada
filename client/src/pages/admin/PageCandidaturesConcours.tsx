import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { publierResultats, useCandidaturesConcours, useListeConcours, type CandidatureGestion } from "../../api/scolarite";
import { Alerte } from "../../composants/Alerte";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation } from "../../composants/Modale";
import { Select } from "../../composants/Select";
import { Tableau } from "../../composants/Tableau";
import { PanneauCandidat } from "../../composants/scolarite/PanneauCandidat";
import { SaisieNotes } from "../../composants/scolarite/SaisieNotes";
import { LienRetour } from "../../composants/vitrine/Elements";
import { libelleNiveau } from "../../utils/format";

const STATUTS = ["EN_ATTENTE_PAIEMENT", "PAYEE", "VALIDEE", "REJETEE", "ADMIS", "LISTE_ATTENTE", "NON_ADMIS"];
const LIBELLES: Record<string, string> = {
  EN_ATTENTE_PAIEMENT: "Non payées", PAYEE: "Payées (à étudier)", VALIDEE: "Validées", REJETEE: "Rejetées",
  ADMIS: "Admis", LISTE_ATTENTE: "Liste d'attente", NON_ADMIS: "Non admis",
};

// UC10 — traiter les candidatures d'un concours et publier les résultats
export default function PageCandidaturesConcours() {
  const { id = "" } = useParams();
  const [statut, setStatut] = useState("");
  const [onglet, setOnglet] = useState<"dossiers" | "notes">("dossiers");
  const [ouvert, setOuvert] = useState<CandidatureGestion | null>(null);
  const [publier, setPublier] = useState(false);
  const [resultat, setResultat] = useState<string | null>(null);
  const client = useQueryClient();
  const concours = useListeConcours();
  const cands = useCandidaturesConcours(id, statut || undefined);

  if (concours.isPending) return <Chargement />;
  const c = concours.data?.find((x) => x.id === id);
  if (concours.error || !c) return <ErreurChargement erreur={concours.error ?? new Error("Concours introuvable")} reessayer={concours.refetch} />;
  const publies = c.statut === "RESULTATS_PUBLIES";

  return (
    <>
      <LienRetour vers="/admin/concours">Concours</LienRetour>
      <EnTetePage
        titre={c.titre}
        sousTitre={`${libelleNiveau(c.niveau)} · ${c.parcours} · ${c.nbPlaces} places · ${c.nbPayees} dossier(s) payé(s) sur ${c.nbCandidatures}`}
        actions={<>
          <BadgeStatut statut={c.statut} />
          {!publies && c.statut !== "BROUILLON" && <Bouton icone="annonce" onClick={() => setPublier(true)}>Publier les résultats</Bouton>}
        </>}
      />
      {resultat && <Alerte type="succes" className="mb-4">{resultat}</Alerte>}
      {publies && <Alerte type="info" className="mb-4">Les résultats sont publiés : les dossiers et les notes ne sont plus modifiables.</Alerte>}

      <div className="flex gap-1 bg-surface-container rounded-lg p-1 mb-4 max-w-md" role="tablist">
        {(["dossiers", "notes"] as const).map((o) => (
          <button key={o} role="tab" aria-selected={onglet === o} onClick={() => setOnglet(o)}
            className={`flex-1 min-h-[40px] rounded-md text-label-lg ${onglet === o ? "bg-surface-lowest text-secondary shadow-carte" : "text-on-surface-variant"}`}>
            {o === "dossiers" ? "Dossiers et pièces" : "Notes et classement"}
          </button>
        ))}
      </div>

      {onglet === "dossiers" ? (
        <Carte sansPadding>
          <div className="p-4 border-b border-bordure max-w-xs">
            <Select label="Filtrer par statut" options={STATUTS.map((s) => ({ valeur: s, libelle: LIBELLES[s] }))} placeholder="Tous les statuts" value={statut} onChange={(e) => setStatut(e.target.value)} />
          </div>
          {cands.isPending ? <Chargement /> : cands.error ? <div className="p-4"><ErreurChargement erreur={cands.error} reessayer={cands.refetch} /></div> : (
            <Tableau
              lignes={cands.data}
              cleLigne={(l) => l.id}
              onClicLigne={setOuvert}
              vide="Aucune candidature pour ce filtre"
              colonnes={[
                { cle: "dossier", titre: "N° dossier", rendu: (l) => <span className="tnum text-body-sm">{l.numeroDossier}</span> },
                { cle: "nom", titre: "Candidat", rendu: (l) => <span className="font-semibold">{l.nom} {l.prenom}</span> },
                { cle: "bac", titre: "Bac", masquerMobile: true, rendu: (l) => `${l.serieBac} · ${l.anneeBac}` },
                { cle: "statut", titre: "Statut", rendu: (l) => <BadgeStatut statut={l.statut} /> },
                { cle: "note", titre: "Note", alignement: "droite", masquerMobile: true, rendu: (l) => <span className="tnum">{l.note ? Number(l.note).toLocaleString("fr-FR") : "—"}</span> },
                { cle: "rang", titre: "Rang", alignement: "droite", masquerMobile: true, rendu: (l) => <span className="tnum">{l.rang ?? "—"}</span> },
                { cle: "action", titre: "", alignement: "droite", rendu: () => <span className="text-label-md text-secondary">Pièces →</span> },
              ]}
            />
          )}
        </Carte>
      ) : (
        <SaisieNotes concoursId={id} modifiable={!publies} />
      )}

      {ouvert && <PanneauCandidat c={ouvert} modifiable={!publies} onFermer={() => setOuvert(null)} />}
      {publier && (
        <Confirmation
          titre="Publier les résultats"
          libelle="Publier définitivement"
          message={<>
            <p>Les candidats seront prévenus par email et une page de résultats (sans les notes) sera publiée sur la vitrine.</p>
            <p className="mt-2 font-semibold">Cette action est définitive : les notes et les décisions ne pourront plus être modifiées.</p>
          </>}
          onConfirmer={async () => {
            const r = await publierResultats(id);
            setResultat(`Résultats publiés : ${r.admis} admis, ${r.listeAttente} en liste d'attente.`);
            await client.invalidateQueries({ queryKey: ["concours"] });
          }}
          onFermer={() => setPublier(false)}
        />
      )}
    </>
  );
}
