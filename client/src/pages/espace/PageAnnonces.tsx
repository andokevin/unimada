import { useDossier } from "../../api/espace";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { CarteBlanche, TitreEspace } from "../../composants/espace/Blocs";
import { TexteMultiligne } from "../../composants/vitrine/Elements";
import { formaterDate, libelleTypePublication } from "../../utils/format";

// RG21 — annonces de l'université : publications publiques et publications qui ciblent l'utilisateur
export default function PageAnnonces() {
  const { data: d, isPending, error, refetch } = useDossier();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  return (
    <>
      <TitreEspace titre="Annonces" sousTitre={`Communications de ${d.universite?.nom ?? "votre université"}, dont celles qui vous concernent personnellement.`} />
      {d.publications.length === 0 ? (
        <CarteBlanche><EtatVide icone="annonce" titre="Aucune annonce" /></CarteBlanche>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          {d.publications.map((p) => (
            <article key={p.id} className="bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden">
              {p.imageUrl && <img src={p.imageUrl} alt={p.titre} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />}
              <div className="p-4 lg:p-5 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
                  {p.epinglee && <span className="inline-flex items-center gap-1 bg-alerte-fond text-alerte px-2 py-0.5 rounded-full text-label-sm uppercase"><Icone nom="epingle" taille={12} />Important</span>}
                  <span className="text-label-md text-secondary">{libelleTypePublication(p.type)}</span>
                  {p.audience !== "PUBLIC" && <span className="bg-succes-fond text-succes px-2 py-0.5 rounded-full text-label-sm">Pour vous</span>}
                  <span>{formaterDate(p.publieeLe)}</span>
                </div>
                <h2 className="text-headline-sm text-primary-container">{p.titre}</h2>
                <TexteMultiligne texte={p.contenu} className="text-body-md text-on-surface-variant" />
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
