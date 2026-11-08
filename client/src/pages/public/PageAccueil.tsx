import { Link } from "react-router-dom";
import { LienBouton } from "../../composants/Bouton";
import { Icone } from "../../composants/Icone";
import { Bloc, ModesPaiement } from "../../composants/vitrine/Elements";

const UNIVERSITES = [
  { slug: "eni", sigle: "ENI", nom: "École Nationale d'Informatique" },
  { slug: "ist", sigle: "IST", nom: "Institut Supérieur de Technologie" },
];

export default function PageAccueil() {
  return (
    <div className="flex flex-col gap-4">
      <section className="bg-primary text-white rounded-xl p-5 flex flex-col gap-2">
        <span className="text-label-sm uppercase tracking-wider text-white/80 font-bold">Plateforme des universités de Madagascar</span>
        <h1 className="text-display">Concours, inscriptions et paiement en ligne</h1>
        <p className="text-body-md text-white/90">
          Inscrivez-vous au concours d'entrée, payez vos frais par Mobile Money et recevez vos documents officiels
          vérifiables, sans vous déplacer.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="flex items-center gap-2 text-headline-sm"><Icone nom="batiment" taille={22} className="text-primary" />Choisissez votre université</h2>
        {UNIVERSITES.map((u) => (
          <Link key={u.slug} to={`/u/${u.slug}`} className="bg-white rounded-xl border border-bordure shadow-carte p-4 flex items-center gap-3 hover:border-primary">
            <span className="w-12 h-12 rounded-lg bg-primary text-white font-bold flex items-center justify-center shrink-0">{u.sigle}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-label-lg text-on-surface">{u.nom}</span>
              <span className="block text-body-sm text-on-surface-variant">Formations, concours ouverts, actualités</span>
            </span>
            <Icone nom="flecheDroite" className="text-primary" />
          </Link>
        ))}
      </section>

      <ModesPaiement />

      <Bloc className="flex flex-col gap-3">
        <p className="text-label-lg">Déjà candidat ou étudiant ?</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <LienBouton to="/connexion" icone="personne">Accéder à mon espace</LienBouton>
          <LienBouton to="/verifier" variante="secondaire" icone="succes">Vérifier un document</LienBouton>
        </div>
      </Bloc>
    </div>
  );
}
