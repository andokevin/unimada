import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { cloturerConcours, publierConcours, useListeConcours, type ConcoursGestion } from "../../api/scolarite";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { LienBouton, Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation } from "../../composants/Modale";
import { Tableau } from "../../composants/Tableau";
import { formaterAr, formaterDate, libelleNiveau } from "../../utils/format";

type Action = { type: "publier" | "cloturer"; c: ConcoursGestion } | null;

// UC05 — liste des concours, publication et clôture
export default function PageListeConcours() {
  const { data, isPending, error, refetch } = useListeConcours();
  const client = useQueryClient();
  const [action, setAction] = useState<Action>(null);

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  async function executer() {
    if (!action) return;
    await (action.type === "publier" ? publierConcours(action.c.id) : cloturerConcours(action.c.id));
    await client.invalidateQueries({ queryKey: ["concours"] });
    client.invalidateQueries({ queryKey: ["gestion", "tdb"] });
  }

  return (
    <>
      <EnTetePage titre="Concours" sousTitre="Créez un concours en brouillon, publiez-le sur la vitrine, puis clôturez-le."
        actions={<LienBouton to="/admin/concours/nouveau" icone="plus">Nouveau concours</LienBouton>} />
      <Carte sansPadding>
        <Tableau
          lignes={data}
          cleLigne={(c) => c.id}
          vide="Aucun concours. Créez le premier."
          colonnes={[
            { cle: "titre", titre: "Concours", rendu: (c) => (
              <Link to={`/admin/concours/${c.id}`} className="block min-w-0">
                <span className="font-semibold text-secondary hover:underline">{c.titre}</span>
                <span className="block text-body-sm text-on-surface-variant">{libelleNiveau(c.niveau)} · {c.parcours} · {c.anneeUniversitaire}</span>
              </Link>
            ) },
            { cle: "statut", titre: "Statut", rendu: (c) => <BadgeStatut statut={c.statut} /> },
            { cle: "dates", titre: "Inscriptions", masquerMobile: true, rendu: (c) => <span className="text-body-sm">{formaterDate(c.dateOuverture, true)} → {formaterDate(c.dateCloture, true)}</span> },
            { cle: "frais", titre: "Frais", alignement: "droite", masquerMobile: true, rendu: (c) => <span className="tnum">{formaterAr(c.fraisConcours)}</span> },
            { cle: "candidats", titre: "Candidats", alignement: "droite", rendu: (c) => <span className="tnum">{c.nbPayees} payé(s) / {c.nbCandidatures}</span> },
            { cle: "actions", titre: "Actions", alignement: "droite", rendu: (c) => (
              <div className="flex flex-wrap justify-end gap-1.5">
                {c.statut === "BROUILLON" && <LienBouton to={`/admin/concours/${c.id}/modifier`} variante="secondaire" taille="sm">Modifier</LienBouton>}
                {c.statut === "BROUILLON" && <Bouton taille="sm" onClick={() => setAction({ type: "publier", c })}>Publier</Bouton>}
                {c.statut === "OUVERT" && <Bouton taille="sm" variante="danger" onClick={() => setAction({ type: "cloturer", c })}>Clôturer</Bouton>}
                {c.statut !== "BROUILLON" && <LienBouton to={`/admin/concours/${c.id}`} variante="secondaire" taille="sm">Candidatures</LienBouton>}
              </div>
            ) },
          ]}
        />
      </Carte>
      {action && (
        <Confirmation
          titre={action.type === "publier" ? "Publier le concours" : "Clôturer le concours"}
          message={action.type === "publier"
            ? <>« {action.c.titre} » sera visible sur la vitrine et ouvert aux inscriptions. Il ne pourra plus être modifié.</>
            : <>Plus aucune candidature ne sera acceptée pour « {action.c.titre} ».</>}
          libelle={action.type === "publier" ? "Publier" : "Clôturer"}
          variante={action.type === "publier" ? "primaire" : "danger"}
          onConfirmer={executer}
          onFermer={() => setAction(null)}
        />
      )}
    </>
  );
}
