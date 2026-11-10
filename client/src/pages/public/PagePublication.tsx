import { useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { usePublicationPublique, useVitrine } from "../../api/public";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { CarteConcoursPrincipal, CarteContact, EncartVerifier } from "../../composants/vitrine/Colonne";
import { FilAriane, TexteMultiligne } from "../../composants/vitrine/Elements";
import { formaterDate, libelleTypePublication } from "../../utils/format";
import PageIntrouvable from "../PageIntrouvable";

// UC06 — une publication publique (sert aussi aux pages de résultats de concours, texte multi-lignes)
export default function PagePublication() {
  const { slug = "", id = "" } = useParams();
  const { data: p, isPending, error, refetch } = usePublicationPublique(slug, id);
  const { data: vitrine } = useVitrine(slug);

  if (isPending) return <Chargement pleinePage />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Cette publication est introuvable ou n'est plus en ligne." />;
  if (error) return <Conteneur className="py-6"><ErreurChargement erreur={error} reessayer={refetch} /></Conteneur>;

  const resultats = p.type === "RESULTAT_CONCOURS";
  const concours = vitrine ? [...vitrine.concours].sort((a, b) => a.dateCloture.localeCompare(b.dateCloture)) : [];
  return (
    <Conteneur className="py-4 lg:py-6 flex flex-col gap-4 lg:gap-6">
      <FilAriane etapes={[
        { libelle: "Accueil", vers: "/" },
        { libelle: vitrine?.universite.sigle ?? slug.toUpperCase(), vers: `/u/${slug}` },
        { libelle: "Actualités", vers: `/u/${slug}#presentation` },
        { libelle: p.titre },
      ]} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <article className="lg:col-span-8 bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden min-w-0">
          {p.imageUrl && <img src={p.imageUrl} alt={p.titre} width={1200} height={600} className="w-full aspect-[2/1] object-cover bg-surface-container" />}
          <div className="p-5 lg:p-8 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
              <span className={`px-2.5 py-1 rounded-full text-label-sm ${resultats ? "bg-succes-fond text-succes" : "bg-surface-container text-on-primary-fixed"}`}>
                {libelleTypePublication(p.type)}
              </span>
              {p.epinglee && <span className="inline-flex items-center gap-1 bg-alerte-fond text-alerte px-2.5 py-1 rounded-full text-label-sm uppercase"><Icone nom="epingle" taille={12} /> Important</span>}
              <span>Publiée le {formaterDate(p.publieeLe ?? p.creeLe)}</span>
            </div>
            <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">{p.titre}</h1>
            <TexteMultiligne texte={p.contenu} className={`text-body-lg text-on-surface max-w-3xl ${resultats ? "tnum" : ""}`} />
            {resultats && (
              <p className="text-body-sm text-on-surface-variant border-t border-bordure pt-3">
                Les candidats admis peuvent finaliser leur inscription depuis leur espace UniMada. Les notes ne sont pas publiées.
              </p>
            )}
          </div>
        </article>
        <aside className="lg:col-span-4 lg:sticky lg:top-[96px] flex flex-col gap-4" aria-label="Informations pratiques">
          {concours[0] && <CarteConcoursPrincipal slug={slug} concours={concours[0]} autres={concours.length - 1} />}
          <EncartVerifier sigle={vitrine?.universite.sigle} />
          {vitrine && <CarteContact u={vitrine.universite} />}
        </aside>
      </div>
    </Conteneur>
  );
}
