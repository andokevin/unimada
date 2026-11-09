import type { ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";

type Type = "info" | "succes" | "attention" | "erreur";

const STYLES: Record<Type, [string, NomIcone]> = {
  info: ["bg-surface-low border-secondary-fixe text-secondary-fonce", "info"],
  succes: ["bg-succes-fond border-succes-bord text-succes", "succes"],
  attention: ["bg-alerte-fond border-alerte-bord text-alerte", "attention"],
  erreur: ["bg-danger-fond border-danger-bord text-danger", "erreur"],
};

interface Props {
  type?: Type;
  titre?: ReactNode;
  children?: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function Alerte({ type = "info", titre, children, className = "", action }: Props) {
  const [cls, icone] = STYLES[type];
  return (
    <div role={type === "erreur" ? "alert" : "status"} className={`flex items-start gap-3 p-3 rounded-lg border ${cls} ${className}`}>
      <Icone nom={icone} className="mt-0.5" />
      <div className="flex-1 min-w-0 text-body-md">
        {titre && <p className="font-semibold">{titre}</p>}
        {children && <div className={titre ? "mt-0.5 text-on-surface" : ""}>{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}
