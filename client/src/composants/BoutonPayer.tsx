import { useState } from "react";
import { api, messageErreur } from "../api/client";
import type { CibleDossier, DemandePaiement } from "../api/types";
import { formaterAr } from "../utils/format";
import { Bouton } from "./Bouton";

interface Props {
  cible: CibleDossier;
  /** Montant affiché sur le bouton (indicatif : le serveur calcule toujours le vrai montant, RG12). */
  montant?: number;
  disabled?: boolean;
  /** Raison affichée sous le bouton quand il est désactivé. */
  raison?: string;
  libelle?: string;
}

// UC08 — Payer avec Mobile Money : le serveur crée le lien Papi, puis le navigateur y est redirigé.
// Le navigateur n'envoie JAMAIS de montant. La confirmation viendra de la page /paiement/retour.
export function BoutonPayer({ cible, montant, disabled, raison, libelle = "Payer avec Mobile Money" }: Props) {
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function payer() {
    setErreur(null);
    setEnvoi(true);
    try {
      const { url } = await api.post<DemandePaiement>("/paiements", cible);
      window.location.assign(url);
    } catch (e) {
      setErreur(messageErreur(e));
      setEnvoi(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Bouton variante="succes" taille="lg" pleineLargeur icone="paiement" chargement={envoi} disabled={disabled} onClick={payer}>
        {envoi ? "Redirection vers le paiement…" : montant ? `${libelle} (${formaterAr(montant)})` : libelle}
      </Bouton>
      {disabled && raison && <p className="text-body-sm text-on-surface-variant text-center">{raison}</p>}
      {erreur && <p role="alert" className="text-body-sm text-danger text-center">{erreur}</p>}
      <div className="flex justify-center gap-1.5">
        <span className="bg-mvola text-black text-label-sm font-bold px-2 py-0.5 rounded">MVola</span>
        <span className="bg-orange text-white text-label-sm font-bold px-2 py-0.5 rounded">Orange Money</span>
        <span className="bg-airtel text-white text-label-sm font-bold px-2 py-0.5 rounded">Airtel Money</span>
      </div>
    </div>
  );
}
