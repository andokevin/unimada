import { Link } from "react-router-dom";
import { useTableauDeBord } from "../../api/scolarite";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Carte } from "../../composants/Carte";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone, type NomIcone } from "../../composants/Icone";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Tableau } from "../../composants/Tableau";
import { useAuth } from "../../contexte/Auth";
import { formaterAr } from "../../utils/format";

// UC14 — tableau de bord de la scolarité
export default function PageTableauDeBord() {
  const { universite } = useAuth();
  const { data, isPending, error, refetch } = useTableauDeBord();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const cartes: { libelle: string; valeur: string | number; icone: NomIcone; vers?: string; detail?: string; accent?: boolean }[] = [
    { libelle: "Total encaissé", valeur: formaterAr(data.totalEncaisse), icone: "paiement", vers: "/admin/paiements", accent: true },
    { libelle: "Concours ouverts", valeur: data.concoursOuverts, icone: "concours", vers: "/admin/concours" },
    { libelle: "Candidatures", valeur: data.candidatures, icone: "personnes", vers: "/admin/candidats", detail: `${data.candidaturesPayees} payée(s)` },
    { libelle: "Admis", valeur: data.admis, icone: "succes", vers: "/admin/candidats?statut=ADMIS" },
    { libelle: "Étudiants inscrits", valeur: data.etudiantsInscrits, icone: "diplome", vers: "/admin/etudiants" },
    { libelle: "Questions non traitées", valeur: data.questionsNouvelles, icone: "question", vers: "/admin/questions" },
  ];

  return (
    <>
      <EnTetePage titre="Tableau de bord" sousTitre={universite ? `${universite.nom} — activité des concours et des encaissements` : undefined} />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        {cartes.map((c) => {
          const corps = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-label-md ${c.accent ? "text-white/80" : "text-slate-600"}`}>{c.libelle}</span>
                <Icone nom={c.icone} taille={18} className={c.accent ? "text-white/80" : "text-primary"} />
              </div>
              <p className={`text-headline-lg tnum mt-1 ${c.accent ? "text-white" : "text-on-surface"}`}>{c.valeur}</p>
              {c.detail && <p className="text-body-sm text-slate-500">{c.detail}</p>}
            </>
          );
          const cls = `rounded-lg border p-4 shadow-carte min-h-[96px] ${c.accent ? "bg-primary border-primary col-span-2 lg:col-span-1" : "bg-white border-bordure hover:border-primary"}`;
          return c.vers ? <Link key={c.libelle} to={c.vers} className={cls}>{corps}</Link> : <div key={c.libelle} className={cls}>{corps}</div>;
        })}
      </div>
      <Carte titre="Répartition par concours" icone="concours" sansPadding>
        <Tableau
          lignes={data.parConcours}
          cleLigne={(l) => l.concours}
          vide="Aucun concours pour le moment"
          colonnes={[
            { cle: "concours", titre: "Concours", rendu: (l) => <span className="font-semibold">{l.concours}</span> },
            { cle: "statut", titre: "Statut", rendu: (l) => <BadgeStatut statut={l.statut} /> },
            { cle: "candidats", titre: "Candidats", alignement: "droite", rendu: (l) => <span className="tnum">{l.candidats}</span> },
            { cle: "encaisse", titre: "Encaissé", alignement: "droite", rendu: (l) => <span className="tnum font-semibold">{formaterAr(l.encaisse)}</span> },
          ]}
        />
      </Carte>
    </>
  );
}
