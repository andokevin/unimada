import { useDossier } from "../../api/espace";
import { PIECES_CANDIDATURE, PIECES_INSCRIPTION } from "../../api/pieces";
import { LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { CarteBlanche, CarteCandidature, CarteEtudiant, CarteProfil, Indicateur, TitreEspace } from "../../composants/espace/Blocs";

// UC12 — Mon dossier : profil, carte étudiant, indicateurs, candidatures et résultats
export default function PageEspace() {
  const { data: d, isPending, error, refetch } = useDossier();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const validee = d.inscriptions.find((i) => i.statut === "VALIDEE");
  const attendues = d.candidatures.length * PIECES_CANDIDATURE.length + d.inscriptions.length * PIECES_INSCRIPTION.length;
  const deposees = d.pieces.filter((p) => p.statut !== "REFUSEE").length;
  const reussis = d.paiements.filter((p) => p.statut === "REUSSI").length;

  return (
    <>
      <TitreEspace titre={`Bonjour ${d.utilisateur.prenom}`} sousTitre="Suivez votre dossier, vos paiements et vos documents officiels." />
      <div className="lg:hidden mb-4"><CarteProfil d={d} compacte /></div>
      <div className="flex flex-col gap-6">
        {validee && <CarteEtudiant d={d} i={validee} />}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <Indicateur icone="concours" valeur={d.candidatures.length} libelle={`Candidature${d.candidatures.length > 1 ? "s" : ""}`} />
          <Indicateur icone="document" valeur={attendues ? `${Math.min(deposees, attendues)}/${attendues}` : deposees} libelle="Pièces déposées" />
          <Indicateur icone="paiement" valeur={reussis} libelle={`Paiement${reussis > 1 ? "s" : ""} confirmé${reussis > 1 ? "s" : ""}`} />
          <Indicateur icone="diplome" valeur={d.documents.length} libelle={`Document${d.documents.length > 1 ? "s" : ""} officiel${d.documents.length > 1 ? "s" : ""}`} />
        </div>
        <section aria-labelledby="titre-candidatures">
          <h2 id="titre-candidatures" className="text-headline-md text-primary-container mb-3">Candidatures & résultats</h2>
          {d.candidatures.length === 0 ? (
            <CarteBlanche>
              <EtatVide icone="concours" titre="Aucune candidature">
                {d.universite && <LienBouton to={`/u/${d.universite.slug}#concours`} variante="secondaire" taille="sm">Voir les concours ouverts</LienBouton>}
              </EtatVide>
            </CarteBlanche>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {d.candidatures.map((c) => <CarteCandidature key={c.id} c={c} inscription={d.inscriptions.find((i) => i.candidatureId === c.id)} />)}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
