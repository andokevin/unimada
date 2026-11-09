import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useListeEtudiants, useStructure } from "../../api/scolarite";
import { Carte } from "../../composants/Carte";
import { Champ } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Select } from "../../composants/Select";
import { Tableau } from "../../composants/Tableau";
import { BoutonsExport, useRechercheDifferee } from "../../composants/scolarite/Exports";
import { formaterDate, libelleNiveau } from "../../utils/format";

const NIVEAUX = ["L1", "L2", "L3", "M1", "M2"].map((n) => ({ valeur: n, libelle: libelleNiveau(n) }));
const AN = new Date().getFullYear();
const ANNEES = [AN + 1, AN, AN - 1, AN - 2].map((a) => `${a - 1}-${a}`).map((a) => ({ valeur: a, libelle: a }));

// UC15 — liste des étudiants inscrits (filtres, recherche, export Excel / CSV)
export default function PageListeEtudiants() {
  const [f, setF] = useState({ parcoursId: "", niveau: "", annee: "" });
  const naviguer = useNavigate();
  const [saisie, q, setQ] = useRechercheDifferee();
  const filtres = { parcoursId: f.parcoursId || undefined, niveau: f.niveau || undefined, annee: f.annee || undefined, q: q || undefined };
  const structure = useStructure();
  const { data, isPending, isFetching, error, refetch } = useListeEtudiants(filtres);
  const maj = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const parcours = (structure.data?.mentions ?? []).flatMap((m) => m.parcours.map((p) => ({ valeur: p.id, libelle: `${m.nom} — ${p.nom}` })));

  return (
    <>
      <EnTetePage titre="Étudiants" sousTitre="Étudiants dont l'inscription est validée" actions={<BoutonsExport liste="etudiants" filtres={filtres} />} />
      <Carte sansPadding>
        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3 border-b border-bordure">
          <Select label="Parcours" placeholder="Tous les parcours" options={parcours} value={f.parcoursId} onChange={maj("parcoursId")} />
          <Select label="Niveau" placeholder="Tous les niveaux" options={NIVEAUX} value={f.niveau} onChange={maj("niveau")} />
          <Select label="Année universitaire" placeholder="Toutes les années" options={ANNEES} value={f.annee} onChange={maj("annee")} />
          <Champ label="Recherche" type="search" placeholder="Nom, email ou matricule" value={saisie} onChange={(e) => setQ(e.target.value)} />
        </div>
        {isPending ? <Chargement /> : error ? <div className="p-4"><ErreurChargement erreur={error} reessayer={refetch} /></div> : (
          <>
            <p className="px-4 pt-3 text-body-sm text-on-surface-variant">{data.length} étudiant(s){isFetching ? " · mise à jour…" : ""}</p>
            <Tableau
              lignes={data}
              cleLigne={(l) => l.id}
              onClicLigne={(l) => naviguer(`/scolarite/personnes/${l.utilisateurId}`, { state: { depuis: "/admin/etudiants" } })}
              vide="Aucun étudiant ne correspond aux filtres"
              colonnes={[
                { cle: "matricule", titre: "Matricule", rendu: (l) => <span className="tnum font-semibold">{l.matricule}</span> },
                { cle: "nom", titre: "Nom", rendu: (l) => `${l.nom} ${l.prenom}` },
                { cle: "contact", titre: "Contact", masquerMobile: true, rendu: (l) => <span className="text-body-sm">{l.email}<br />{l.telephone}</span> },
                { cle: "parcours", titre: "Parcours", rendu: (l) => <span className="text-body-sm">{libelleNiveau(l.niveau)} — {l.parcours}</span> },
                { cle: "annee", titre: "Année", masquerMobile: true, rendu: (l) => <span className="tnum">{l.anneeUniversitaire}</span> },
                { cle: "date", titre: "Inscrit le", masquerMobile: true, rendu: (l) => formaterDate(l.valideeLe, true) },
              ]}
            />
          </>
        )}
      </Carte>
    </>
  );
}
