import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Icone } from "./Icone";

// Style commun des champs : hauteur 44px, texte 16px (évite le zoom auto sur Android/iOS), focus 2px primaire.
export const classesChamp =
  "w-full min-h-[48px] px-4 rounded-lg bg-surface-lowest text-on-surface text-body-lg border border-outline-variant placeholder:text-outline " +
  "focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary disabled:bg-surface-low disabled:text-outline";

interface PropsEnveloppe {
  id: string;
  label?: ReactNode;
  requis?: boolean;
  aide?: ReactNode;
  erreur?: string | null;
  children: ReactNode;
  className?: string;
}

/** Libellé au-dessus, aide et message d'erreur en dessous. */
export function EnveloppeChamp({ id, label, requis, aide, erreur, children, className = "" }: PropsEnveloppe) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-label-md text-on-surface-variant">
          {label} {requis && <span className="text-danger">*</span>}
        </label>
      )}
      {children}
      {erreur ? (
        <span id={`${id}-erreur`} className="text-body-sm text-danger">{erreur}</span>
      ) : aide ? (
        <span className="text-body-sm text-on-surface-variant">{aide}</span>
      ) : null}
    </div>
  );
}

interface PropsChamp extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  aide?: ReactNode;
  erreur?: string | null;
  conteneurClassName?: string;
}

export const Champ = forwardRef<HTMLInputElement, PropsChamp>(function Champ(
  { label, aide, erreur, required, id, className = "", conteneurClassName, type, ...reste },
  ref,
) {
  const auto = useId();
  const idChamp = id ?? auto;
  const [visible, setVisible] = useState(false);
  const motDePasse = type === "password";
  return (
    <EnveloppeChamp id={idChamp} label={label} requis={required} aide={aide} erreur={erreur} className={conteneurClassName}>
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={idChamp}
          type={motDePasse && visible ? "text" : type}
          required={required}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur ? `${idChamp}-erreur` : undefined}
          className={`${classesChamp} ${motDePasse ? "pr-12" : ""} ${erreur ? "border-danger" : ""} ${className}`}
          {...reste}
        />
        {motDePasse && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-1 w-11 h-11 flex items-center justify-center text-on-surface-variant hover:text-on-surface"
            aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            <Icone nom={visible ? "oeilBarre" : "oeil"} taille={18} />
          </button>
        )}
      </div>
    </EnveloppeChamp>
  );
});

interface PropsZoneTexte extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  aide?: ReactNode;
  erreur?: string | null;
  conteneurClassName?: string;
}

export const ZoneTexte = forwardRef<HTMLTextAreaElement, PropsZoneTexte>(function ZoneTexte(
  { label, aide, erreur, required, id, className = "", conteneurClassName, rows = 4, ...reste },
  ref,
) {
  const auto = useId();
  const idChamp = id ?? auto;
  return (
    <EnveloppeChamp id={idChamp} label={label} requis={required} aide={aide} erreur={erreur} className={conteneurClassName}>
      <textarea
        ref={ref}
        id={idChamp}
        rows={rows}
        required={required}
        aria-invalid={erreur ? true : undefined}
        className={`${classesChamp} py-2.5 ${erreur ? "border-danger" : ""} ${className}`}
        {...reste}
      />
    </EnveloppeChamp>
  );
});
