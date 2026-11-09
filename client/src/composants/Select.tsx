import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { classesChamp, EnveloppeChamp } from "./Champ";
import { Icone } from "./Icone";

export interface OptionSelect {
  valeur: string;
  libelle: string;
}

interface PropsSelect extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  options: OptionSelect[];
  /** Première option vide (ex. « Tous les statuts »). */
  placeholder?: string;
  aide?: ReactNode;
  erreur?: string | null;
  conteneurClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, PropsSelect>(function Select(
  { label, options, placeholder, aide, erreur, required, id, className = "", conteneurClassName, ...reste },
  ref,
) {
  const auto = useId();
  const idChamp = id ?? auto;
  return (
    <EnveloppeChamp id={idChamp} label={label} requis={required} aide={aide} erreur={erreur} className={conteneurClassName}>
      <div className="relative">
        <select
          ref={ref}
          id={idChamp}
          required={required}
          aria-invalid={erreur ? true : undefined}
          className={`${classesChamp} appearance-none pr-10 ${erreur ? "border-danger" : ""} ${className}`}
          {...reste}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.valeur} value={o.valeur}>{o.libelle}</option>
          ))}
        </select>
        <Icone nom="chevronBas" taille={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
      </div>
    </EnveloppeChamp>
  );
});
