import { useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { usePublicationPublique } from "../../api/public";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { Bloc, LienRetour, TexteMultiligne } from "../../composants/vitrine/Elements";
import { formaterDate, libelleTypePublication } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC06 — une publication publique (sert aussi aux pages de résultats de concours, texte multi-lignes)
export default function PagePublication() {
  const { slug = "", id = "" } = useParams();
  const { data: p, isPending, error, refetch } = usePublicationPublique(slug, id);

  if (isPending) return <Chargement />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Cette publication est introuvable ou n'est plus en ligne." />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const resultats = p.type === "RESULTAT_CONCOURS";
  return (
    <article className="flex flex-col gap-3">
      <LienRetour vers={`/u/${slug}`}>Retour à la vitrine</LienRetour>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`px-2 py-0.5 rounded text-label-sm font-bold ${resultats ? "bg-succes-fond text-succes" : "bg-surface-container text-secondary"}`}>
          {libelleTypePublication(p.type)}
        </span>
        {p.epinglee && <span className="inline-flex items-center gap-1 text-label-sm text-alerte"><Icone nom="epingle" taille={12} /> Épinglée</span>}
        <span className="text-label-sm text-on-surface-variant">Publiée le {formaterDate(p.publieeLe ?? p.creeLe)}</span>
      </div>
      <h1 className="text-headline-lg text-on-surface">{p.titre}</h1>
      {p.imageUrl && <img src={p.imageUrl} alt={p.titre} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover rounded-lg border border-bordure bg-surface-low" />}
      <Bloc>
        <TexteMultiligne texte={p.contenu} className={`text-body-lg text-on-surface ${resultats ? "tnum" : ""}`} />
      </Bloc>
      {resultats && (
        <p className="text-body-sm text-on-surface-variant">
          Les candidats admis peuvent finaliser leur inscription depuis leur espace UniMada. Les notes ne sont pas publiées.
        </p>
      )}
    </article>
  );
}
