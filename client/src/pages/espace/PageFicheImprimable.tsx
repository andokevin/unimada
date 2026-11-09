import { useParams } from "react-router-dom";
import { useFicheInscription } from "../../api/espace";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { BarreImpression, ChampOfficiel, FeuilleA4, TitreDocument } from "../../composants/FeuilleA4";
import { formaterDate, libelleNiveau } from "../../utils/format";

// UC11 — fiche d'inscription imprimable, à signer puis à déposer (pièce FICHE_INSCRIPTION_SIGNEE)
export default function PageFicheImprimable() {
  const { id = "" } = useParams();
  const { data: f, isPending, error, refetch } = useFicheInscription(id);
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;
  const e = f.etudiant;

  return (
    <>
      <BarreImpression retour={`/espace/inscriptions/${id}`} libelle="Imprimer la fiche" />
      <FeuilleA4 universite={f.universite} sigle={f.sigle}>
        <TitreDocument titre="Fiche d'inscription" sousTitre={`Année universitaire ${f.anneeUniversitaire}`} />
        <div className="flex gap-4 mb-4">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <ChampOfficiel libelle="Nom" valeur={e.nom} />
            <ChampOfficiel libelle="Prénoms" valeur={e.prenom} />
            <ChampOfficiel libelle="Né(e) le" valeur={`${formaterDate(e.dateNaissance)} à ${f.lieuNaissance}`} large />
          </div>
          <div className="w-[30mm] h-[40mm] border-2 border-dashed border-outline rounded flex items-center justify-center text-center text-label-sm text-on-surface-variant shrink-0">
            Photo d'identité
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
          <ChampOfficiel libelle="Sexe" valeur={f.sexe === "M" ? "Masculin" : "Féminin"} />
          <ChampOfficiel libelle="Nationalité" valeur={f.nationalite} />
          <ChampOfficiel libelle="Nom du père" valeur={f.nomPere} />
          <ChampOfficiel libelle="Nom de la mère" valeur={f.nomMere} />
          <ChampOfficiel libelle="Adresse" valeur={f.adresse} large />
          <ChampOfficiel libelle="Téléphone" valeur={e.telephone} />
          <ChampOfficiel libelle="Email" valeur={e.email} />
          <ChampOfficiel libelle="Personne à contacter" valeur={f.contactUrgence} large />
          <ChampOfficiel libelle="Établissement d'origine" valeur={f.etablissementOrigine} large />
          <ChampOfficiel libelle="Niveau" valeur={libelleNiveau(f.niveau)} />
          <ChampOfficiel libelle="Parcours" valeur={f.parcours} />
        </div>
        <p className="text-body-md italic mb-6">
          Je soussigné(e) certifie l'exactitude des renseignements portés sur cette fiche et m'engage à respecter le
          règlement intérieur de l'établissement.
        </p>
        <div className="grid grid-cols-2 gap-6 saut-eviter">
          <div>
            <p className="text-label-md">Fait à ………………………, le ………………</p>
            <p className="text-label-md mt-2">Signature de l'étudiant(e) :</p>
            <div className="h-24 border border-outline rounded mt-1" />
          </div>
          <div>
            <p className="text-label-md">Visa du service de la scolarité :</p>
            <div className="h-[7.25rem] border border-outline rounded mt-1" />
          </div>
        </div>
        <p className="text-label-sm text-on-surface-variant mt-6 text-center tnum">Fiche n° {f.id.slice(0, 8).toUpperCase()} · éditée le {formaterDate(f.creeLe)}</p>
      </FeuilleA4>
    </>
  );
}
