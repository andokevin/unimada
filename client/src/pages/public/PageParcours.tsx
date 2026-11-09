import { useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { useParcoursPublic, useVitrine } from "../../api/public";
import { LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { CarteContact, EncartVerifier } from "../../composants/vitrine/Colonne";
import { Bloc, CarteConcours, FilAriane, TexteMultiligne, TitreSection } from "../../composants/vitrine/Elements";
import type { NomIcone } from "../../composants/Icone";
import PageIntrouvable from "../PageIntrouvable";

// UC06 — page d'un parcours : description, débouchés, conditions d'admission, concours ouverts
export default function PageParcours() {
  const { slug = "", id = "" } = useParams();
  const { data, isPending, error, refetch } = useParcoursPublic(slug, id);
  const { data: vitrine } = useVitrine(slug);

  if (isPending) return <Chargement pleinePage />;
  if (error instanceof ErreurApi && error.statut === 404) return <PageIntrouvable message="Ce parcours est introuvable." />;
  if (error) return <Conteneur className="py-6"><ErreurChargement erreur={error} reessayer={refetch} /></Conteneur>;

  const p = { ...data, description: data.description ?? "", debouches: data.debouches ?? "", conditionsAdmission: data.conditionsAdmission ?? "", concours: data.concours ?? [] };
  const u = vitrine?.universite;
  const sections: [string, string, NomIcone, string][] = [
    ["Présentation", "Le parcours", "info", p.description],
    ["Débouchés", "Après la formation", "diplome", p.debouches],
    ["Conditions d'admission", "Admission", "succes", p.conditionsAdmission],
    [`La mention ${p.mention}`, "Mention", "batiment", p.mentionDescription ?? ""],
  ];
  const remplies = sections.filter(([, , , t]) => t.trim());

  return (
    <Conteneur className="py-4 lg:py-6 flex flex-col gap-4 lg:gap-6">
      <FilAriane etapes={[
        { libelle: "Accueil", vers: "/" },
        { libelle: u?.sigle ?? slug.toUpperCase(), vers: `/u/${slug}` },
        { libelle: "Filières", vers: `/u/${slug}#filieres` },
        { libelle: p.nom },
      ]} />

      <section className="bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden">
        {p.imageUrl && <img src={p.imageUrl} alt={p.nom} width={1200} height={600} className="w-full aspect-[3/1] lg:aspect-[4/1] object-cover bg-surface-container" />}
        <div className="p-4 lg:p-6 flex flex-col gap-2">
          <p className="text-label-sm uppercase text-secondary">Mention {p.mention}{u ? ` · ${u.nom}` : ""}</p>
          <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">{p.nom}</h1>
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-primary-fixed text-label-sm">Code {p.code}</span>
            {p.concours.length > 0 && <span className="px-2.5 py-1 rounded-full bg-succes-fond text-succes text-label-sm">{p.concours.length} concours ouvert{p.concours.length > 1 ? "s" : ""}</span>}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
          {remplies.length === 0 && <Bloc><p className="text-body-md text-on-surface-variant">La présentation détaillée de ce parcours sera bientôt disponible.</p></Bloc>}
          {remplies.map(([titre, surtitre, icone, texte]) => (
            <Bloc key={titre}>
              <TitreSection surtitre={surtitre} titre={titre} icone={icone} />
              <TexteMultiligne texte={texte} className="text-body-lg text-on-surface-variant" />
            </Bloc>
          ))}
        </div>
        <aside className="lg:col-span-4 lg:sticky lg:top-[96px] flex flex-col gap-4" aria-label="Concours et informations pratiques">
          <section aria-labelledby="concours-parcours" className="flex flex-col gap-3">
            <h2 id="concours-parcours" className="text-headline-md text-primary-container">Concours ouverts</h2>
            {p.concours.length === 0 ? (
              <div className="bg-surface-lowest rounded-xl border border-bordure p-4 flex flex-col gap-3">
                <p className="text-body-md text-on-surface-variant">Aucun concours n'est ouvert pour ce parcours actuellement.</p>
                <LienBouton to={`/u/${slug}#concours`} variante="secondaire">Voir tous les concours</LienBouton>
              </div>
            ) : p.concours.map((c) => <CarteConcours key={c.id} slug={slug} concours={c} />)}
          </section>
          <EncartVerifier sigle={u?.sigle} />
          {u && <CarteContact u={u} />}
        </aside>
      </div>
    </Conteneur>
  );
}
