import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useListeCandidats, useListeConcours } from "../../api/scolarite";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Carte } from "../../composants/Carte";
import { Champ } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Select } from "../../composants/Select";
import { Tableau } from "../../composants/Tableau";
import { BoutonsExport, useRechercheDifferee } from "../../composants/scolarite/Exports";

const STATUTS = [
  ["EN_ATTENTE_PAIEMENT", "Non payée"], ["PAYEE", "Payée"], ["VALIDEE", "Validée"], ["REJETEE", "Rejetée"],
  ["ADMIS", "Admis"], ["LISTE_ATTENTE", "Liste d'attente"], ["NON_ADMIS", "Non admis"],
].map(([valeur, libelle]) => ({ valeur, libelle }));

// UC15 — liste des candidats (filtres, recherche, export Excel / CSV)
export default function PageListeCandidats() {
  const [params, setParams] = useSearchParams();
  const naviguer = useNavigate();
  const location = useLocation();
  const concoursId = params.get("concoursId") ?? "";
  const statut = params.get("statut") ?? "";
  const [saisie, q, setQ] = useRechercheDifferee();
  const filtres = { concoursId: concoursId || undefined, statut: statut || undefined, q: q || undefined };
  const concours = useListeConcours();
  const { data, isPending, isFetching, error, refetch } = useListeCandidats(filtres);
  const changer = (cle: string) => (e: { target: { value: string } }) => {
    const p = new URLSearchParams(params);
    if (e.target.value) p.set(cle, e.target.value); else p.delete(cle);
    setParams(p, { replace: true });
  };

  return (
    <>
      <EnTetePage titre="Candidats" sousTitre="Liste des candidatures de votre université" actions={<BoutonsExport liste="candidats" filtres={filtres} />} />
      <Carte sansPadding>
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-bordure">
          <Select label="Concours" placeholder="Tous les concours" value={concoursId} onChange={changer("concoursId")}
            options={(concours.data ?? []).map((c) => ({ valeur: c.id, libelle: c.titre }))} />
          <Select label="Statut" placeholder="Tous les statuts" options={STATUTS} value={statut} onChange={changer("statut")} />
          <Champ label="Recherche" type="search" placeholder="Nom, email ou n° de dossier" value={saisie} onChange={(e) => setQ(e.target.value)} />
        </div>
        {isPending ? <Chargement /> : error ? <div className="p-4"><ErreurChargement erreur={error} reessayer={refetch} /></div> : (
          <>
            <p className="px-4 pt-3 text-body-sm text-on-surface-variant">{data.length} candidat(s){isFetching ? " · mise à jour…" : ""}</p>
            <Tableau
              lignes={data}
              cleLigne={(l) => l.id}
              onClicLigne={(l) => naviguer(`/scolarite/personnes/${l.utilisateurId}`, { state: { depuis: location.pathname + location.search } })}
              vide="Aucun candidat ne correspond aux filtres"
              colonnes={[
                { cle: "dossier", titre: "N° dossier", rendu: (l) => <span className="tnum text-body-sm">{l.numeroDossier}</span> },
                { cle: "nom", titre: "Nom", rendu: (l) => <span className="font-semibold">{l.nom} {l.prenom}</span> },
                { cle: "contact", titre: "Contact", masquerMobile: true, rendu: (l) => <span className="text-body-sm">{l.email}<br />{l.telephone}</span> },
                { cle: "bac", titre: "Bac", masquerMobile: true, rendu: (l) => `${l.serieBac} · ${l.anneeBac}` },
                { cle: "concours", titre: "Concours", masquerMobile: true, rendu: (l) => <span className="text-body-sm">{l.concours}</span> },
                { cle: "statut", titre: "Statut", rendu: (l) => <BadgeStatut statut={l.statut} /> },
                { cle: "note", titre: "Note", alignement: "droite", rendu: (l) => <span className="tnum">{l.note ? Number(l.note).toLocaleString("fr-FR") : "—"}</span> },
                { cle: "rang", titre: "Rang", alignement: "droite", masquerMobile: true, rendu: (l) => <span className="tnum">{l.rang ?? "—"}</span> },
              ]}
            />
          </>
        )}
      </Carte>
    </>
  );
}
