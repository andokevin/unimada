import { Link } from "react-router-dom";
import type { UniversiteAnnuaire } from "../../api/public";
import { formaterAr, formaterDate } from "../../utils/format";
import { Icone } from "../Icone";

/** Carte d'une université de l'annuaire : uniquement des données réelles ; un bloc sans donnée n'est pas affiché. */
export function CarteUniversite({ u }: { u: UniversiteAnnuaire }) {
  const autres = u.mentions.length - 3;
  return (
    <article className="bg-surface-lowest border border-bordure rounded-xl shadow-carte p-4 lg:p-5 flex flex-col gap-3 hover:shadow-flottant transition-shadow">
      <div className="flex items-start justify-between gap-3">
        {u.logoUrl ? (
          <img src={u.logoUrl} alt={`Logo ${u.sigle}`} loading="lazy" width={48} height={48} className="w-12 h-12 rounded-lg object-contain bg-surface-lowest border border-bordure shrink-0" />
        ) : (
          <span className="w-12 h-12 rounded-lg bg-primary-container text-white font-titre font-bold text-body-md flex items-center justify-center shrink-0" aria-hidden="true">
            {u.sigle.slice(0, 4)}
          </span>
        )}
        <div className="flex flex-wrap justify-end gap-1.5">
          <span className="px-2 py-1 rounded-full bg-surface-container text-on-primary-fixed text-label-sm">
            {u.type === "PUBLIQUE" ? "Établissement public" : "Établissement privé"}
          </span>
          {u.concoursOuverts > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-succes-fond text-succes text-label-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary" aria-hidden="true" />
              {u.concoursOuverts} concours ouvert{u.concoursOuverts > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      <div className="min-w-0">
        <h3 className="text-headline-md text-primary-container">{u.nom}</h3>
        {u.adresse && (
          <p className="flex items-center gap-1 text-body-sm text-on-surface-variant mt-1">
            <Icone nom="lieu" taille={14} className="text-secondary" /> {u.adresse}
          </p>
        )}
      </div>
      {u.presentation && <p className="text-body-md text-on-surface-variant line-clamp-2">{u.presentation}</p>}

      {u.mentions.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Mentions">
          {u.mentions.slice(0, 3).map((m) => (
            <li key={m} className="px-2 py-1 rounded-md bg-surface-low border border-bordure text-body-sm text-primary-container">{m}</li>
          ))}
          {autres > 0 && <li className="px-2 py-1 text-body-sm text-on-surface-variant">+{autres}</li>}
        </ul>
      )}

      {u.concoursOuverts > 0 && u.prochaineCloture && (
        <dl className="grid grid-cols-2 gap-2 bg-surface-low rounded-lg p-3">
          <div>
            <dt className="text-label-sm uppercase text-on-surface-variant">Prochaine clôture</dt>
            <dd className="text-label-lg text-primary-container">{formaterDate(u.prochaineCloture)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-label-sm uppercase text-on-surface-variant">Frais dès</dt>
            <dd className="text-label-lg text-secondary tnum">{formaterAr(u.fraisMin)}</dd>
          </div>
        </dl>
      )}

      <div className="mt-auto pt-2 border-t border-bordure flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-body-sm text-on-surface-variant">
          <Icone nom="paiement" taille={16} className="text-tertiary-fonce" /> Paiement Mobile Money
        </span>
        <Link to={`/u/${u.slug}`} className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg border-[1.5px] border-outline-variant text-label-md text-primary-container hover:bg-surface-low">
          {u.concoursOuverts > 0 ? "Consulter les concours" : "Découvrir"} <Icone nom="flecheDroite" taille={16} />
          <span className="sr-only"> — {u.nom}</span>
        </Link>
      </div>
    </article>
  );
}
