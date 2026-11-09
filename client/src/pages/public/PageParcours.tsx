import { useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { useParcoursPublic } from "../../api/public";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Bloc, CarteConcours, LienRetour, ModesPaiement, TexteMultiligne, TitreSection } from "../../composants/vitrine/Elements";
import PageIntrouvable from "../PageIntrouvable";

// UC06 — page d'un parcours : description, débouchés, conditions d'admission, concours ouverts
export default function PageParcours() {
  const { slug = "", id = "" } = useParams();
  const { data, isPending, error, refetch } = useParcoursPublic(slug, id);

  if (isPending) return <Chargement />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Ce parcours est introuvable." />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  const p = { ...data, description: data.description ?? "", debouches: data.debouches ?? "", conditionsAdmission: data.conditionsAdmission ?? "", concours: data.concours ?? [] };
  const rien = !p.description.trim() && !p.debouches.trim() && !p.conditionsAdmission.trim();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <LienRetour vers={`/u/${slug}#formations`}>Toutes les formations</LienRetour>
        <p className="text-label-sm uppercase tracking-wider text-primary font-bold">Mention {p.mention}</p>
        <h1 className="text-headline-lg text-on-surface">{p.nom}</h1>
        <span className="inline-block mt-1 bg-surface-container text-primary text-label-sm font-bold px-2 py-0.5 rounded">Code {p.code}</span>
      </div>
      {p.imageUrl && (
        <img src={p.imageUrl} alt={p.nom} loading="lazy" width={1200} height={600} className="w-full aspect-[2/1] object-cover rounded-xl border border-bordure bg-surface-low" />
      )}

      {p.description.trim() && (
        <Bloc>
          <TitreSection icone="info" titre="Présentation" />
          <TexteMultiligne texte={p.description} className="text-body-md text-on-surface-variant" />
        </Bloc>
      )}
      {p.debouches.trim() && (
        <Bloc>
          <TitreSection icone="diplome" titre="Débouchés" />
          <TexteMultiligne texte={p.debouches} className="text-body-md text-on-surface-variant" />
        </Bloc>
      )}
      {p.conditionsAdmission.trim() && (
        <Bloc>
          <TitreSection icone="succes" titre="Conditions d'admission" />
          <TexteMultiligne texte={p.conditionsAdmission} className="text-body-md text-on-surface-variant" />
        </Bloc>
      )}
      {rien && (
        <Bloc><p className="text-body-md text-on-surface-variant">La présentation détaillée de ce parcours sera bientôt disponible.</p></Bloc>
      )}
      {p.mentionDescription?.trim() && (
        <Bloc>
          <TitreSection icone="batiment" titre={`La mention ${p.mention}`} />
          <TexteMultiligne texte={p.mentionDescription} className="text-body-md text-on-surface-variant" />
        </Bloc>
      )}

      <section className="flex flex-col gap-2">
        <TitreSection icone="concours" titre="Concours ouverts" />
        {p.concours.length === 0 ? (
          <Bloc><p className="text-body-md text-on-surface-variant">Aucun concours n'est ouvert pour ce parcours actuellement.</p></Bloc>
        ) : (
          <>
            {p.concours.map((c) => <CarteConcours key={c.id} slug={slug} concours={c} />)}
            <ModesPaiement />
          </>
        )}
      </section>
    </div>
  );
}
