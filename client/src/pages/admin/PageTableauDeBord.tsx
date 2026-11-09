import { Link } from "react-router-dom";
import { useTableauDeBord } from "../../api/scolarite";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { LienBouton } from "../../composants/Bouton";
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

  const cartes: { libelle: string; valeur: string | number; icone: NomIcone; vers: string; detail?: string }[] = [
    { libelle: "Concours ouverts", valeur: data.concoursOuverts, icone: "concours", vers: "/admin/concours" },
    { libelle: "Candidatures", valeur: data.candidatures, icone: "personnes", vers: "/admin/candidats", detail: `${data.candidaturesPayees} payée(s)` },
    { libelle: "Admis", valeur: data.admis, icone: "succes", vers: "/admin/candidats?statut=ADMIS" },
    { libelle: "Étudiants inscrits", valeur: data.etudiantsInscrits, icone: "diplome", vers: "/admin/etudiants" },
    { libelle: "Questions non traitées", valeur: data.questionsNouvelles, icone: "question", vers: "/admin/questions" },
  ];
  const tauxPaiement = data.candidatures ? Math.round((data.candidaturesPayees / data.candidatures) * 100) : 0;

  return (
    <>
      <EnTetePage titre="Tableau de bord" sousTitre={universite ? `${universite.nom} — concours, inscriptions et encaissements` : undefined}
        actions={<LienBouton to="/admin/concours/nouveau" icone="plus">Nouveau concours</LienBouton>} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
        {/* Total encaissé, mis en avant */}
        <Link to="/admin/paiements" className="xl:row-span-2 rounded-xl bg-primary-container text-white p-5 lg:p-6 flex flex-col justify-between gap-6 shadow-flottant hover:bg-primary">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-primary-fixe-dim uppercase">Total encaissé</span>
            <Icone nom="paiement" className="text-tertiary-fixe" />
          </div>
          <p className="font-titre text-display-mobile lg:text-display text-white tnum">{formaterAr(data.totalEncaisse)}</p>
          <div>
            <div className="flex justify-between text-body-sm text-surface-high mb-1.5">
              <span>Candidatures payées</span><span className="tnum">{data.candidaturesPayees}/{data.candidatures} · {tauxPaiement} %</span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden" role="progressbar" aria-valuenow={tauxPaiement} aria-valuemin={0} aria-valuemax={100} aria-label="Taux de candidatures payées">
              <div className="h-full bg-tertiary-fixe" style={{ width: `${tauxPaiement}%` }} />
            </div>
          </div>
        </Link>
        <div className="xl:col-span-2 grid grid-cols-2 lg:grid-cols-3 gap-4">
          {cartes.map((c) => (
            <Link key={c.libelle} to={c.vers} className="rounded-xl border border-bordure bg-surface-lowest p-4 shadow-carte min-h-[112px] flex flex-col justify-between hover:border-secondary">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-md text-on-surface-variant">{c.libelle}</span>
                <span className="w-9 h-9 rounded-lg bg-surface-low text-secondary flex items-center justify-center"><Icone nom={c.icone} taille={18} /></span>
              </div>
              <div>
                <p className="font-titre text-headline-lg text-primary-container tnum">{c.valeur}</p>
                {c.detail && <p className="text-body-sm text-on-surface-variant">{c.detail}</p>}
              </div>
            </Link>
          ))}
        </div>
      </div>

      <Carte titre="Répartition par concours" icone="concours" sansPadding>
        <Tableau
          lignes={data.parConcours}
          cleLigne={(l) => l.concours}
          vide="Aucun concours pour le moment"
          colonnes={[
            { cle: "concours", titre: "Concours", rendu: (l) => <span className="font-medium text-primary-container">{l.concours}</span> },
            { cle: "statut", titre: "Statut", rendu: (l) => <BadgeStatut statut={l.statut} /> },
            { cle: "candidats", titre: "Candidats", alignement: "droite", rendu: (l) => <span className="tnum">{l.candidats}</span> },
            { cle: "encaisse", titre: "Encaissé", alignement: "droite", rendu: (l) => <span className="tnum font-semibold text-primary-container">{formaterAr(l.encaisse)}</span> },
          ]}
        />
      </Carte>
    </>
  );
}
