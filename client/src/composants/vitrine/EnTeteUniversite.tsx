import { useState } from "react";
import type { UniversitePublique } from "../../api/types";
import { Bouton } from "../Bouton";
import { Icone } from "../Icone";
import { lienCarte, Puce, TexteMultiligne } from "./Elements";

/** Carte d'en-tête d'une université : sigle ou logo, nom, présentation, adresse, fondation, partage. */
export function EnTeteUniversite({ u, concoursOuverts }: { u: UniversitePublique; concoursOuverts: number }) {
  const [copie, setCopie] = useState(false);

  async function partager() {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) await navigator.share({ title: u.nom, url });
      else { await navigator.clipboard.writeText(url); setCopie(true); setTimeout(() => setCopie(false), 2500); }
    } catch { /* partage annulé par l'utilisateur */ }
  }

  return (
    <section className="bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 lg:p-6 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {u.logoUrl ? (
          <img src={u.logoUrl} alt={`Logo ${u.sigle}`} width={96} height={96} className="w-20 h-20 lg:w-24 lg:h-24 rounded-xl object-contain border border-bordure bg-surface-lowest shrink-0" />
        ) : (
          <div className="w-20 h-20 lg:w-24 lg:h-24 rounded-xl bg-primary-container text-white flex flex-col items-center justify-center shrink-0" aria-hidden="true">
            <span className="font-titre font-extrabold text-headline-lg leading-none">{u.sigle.slice(0, 4)}</span>
            {u.anneeFondation && <span className="text-label-sm mt-1 text-primary-fixe-dim">FONDÉE {u.anneeFondation}</span>}
          </div>
        )}
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Puce icone="batiment">{u.type === "PUBLIQUE" ? "Établissement public d'enseignement supérieur" : "Établissement privé d'enseignement supérieur"}</Puce>
            {concoursOuverts > 0 && <Puce ton="succes">{concoursOuverts} concours ouvert{concoursOuverts > 1 ? "s" : ""}</Puce>}
          </div>
          <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">{u.nom}</h1>
          <TexteMultiligne texte={u.presentation} className="text-body-lg text-on-surface-variant max-w-4xl" />
        </div>
        <div className="flex sm:flex-col gap-2 shrink-0">
          <Bouton variante="secondaire" taille="sm" icone="partager" onClick={partager} aria-live="polite">{copie ? "Lien copié" : "Partager"}</Bouton>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-3 border-t border-bordure text-body-sm text-on-surface-variant">
        {u.adresse && (
          <li><a href={lienCarte(u.adresse)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 min-h-[32px] hover:text-secondary"><Icone nom="lieu" taille={16} className="text-secondary" />{u.adresse}</a></li>
        )}
        {u.anneeFondation && <li className="inline-flex items-center gap-1.5 min-h-[32px]"><Icone nom="calendrier" taille={16} className="text-secondary" />Fondée en <strong className="text-primary-container">{u.anneeFondation}</strong></li>}
        <li className="inline-flex items-center"><Puce ton="sombre" icone="paiement">Paiement Mobile Money (MVola · Orange · Airtel)</Puce></li>
      </ul>
    </section>
  );
}
