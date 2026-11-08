// Client Papi.mg — API « payment-links » (voir docs/PAPI_INTEGRATION_GUIDE.md).
// POST {base}/dashboard/api/payment-links, en-tête « Token », mode test par requête (isTestMode).
import { z } from "zod";
import { env } from "../config/env.js";
import { AppError } from "./erreurs.js";

const CHEMIN = "/dashboard/api/payment-links";
export const MONTANT_MINIMUM = 300; // Ar, minimum imposé par Papi (RG06)

export type DemandeLien = {
  reference: string; // notre id de paiement : Papi le renvoie dans merchantPaymentReference
  montant: number;
  description: string;
  clientNom: string;
  clientEmail?: string | null;
  clientTelephone?: string | null;
  notificationUrl: string;
  successUrl: string;
  failureUrl: string;
};

const reponseSchema = z.object({
  data: z.object({ paymentLink: z.string().url(), notificationToken: z.string().min(1) }),
});

export async function creerLienPaiement(d: DemandeLien): Promise<{ url: string; notificationToken: string }> {
  let res: Response;
  try {
    res = await fetch(`${env.PAPI_BASE_URL}${CHEMIN}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Token: env.PAPI_API_KEY },
      body: JSON.stringify({
        clientName: d.clientNom.slice(0, 120),
        amount: d.montant, // entier en Ariary, calculé par NOTRE serveur
        reference: d.reference,
        description: d.description.slice(0, 255),
        notificationUrl: d.notificationUrl,
        successUrl: d.successUrl,
        failureUrl: d.failureUrl,
        ...(d.clientEmail ? { payerEmail: d.clientEmail } : {}),
        ...(d.clientTelephone ? { payerPhone: d.clientTelephone } : {}),
        isTestMode: env.PAPI_MODE_TEST,
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    console.error("Papi injoignable", err);
    throw new AppError(502, "PAPI_INJOIGNABLE", "Le service de paiement ne répond pas, réessayez");
  }
  if (!res.ok) {
    console.error("Papi a refusé la demande", res.status, await res.text().catch(() => ""));
    throw new AppError(502, "PAPI_ERREUR", "Le service de paiement a refusé la demande");
  }
  const lu = reponseSchema.safeParse(await res.json().catch(() => null));
  if (!lu.success) throw new AppError(502, "PAPI_REPONSE_INVALIDE", "Réponse inattendue du service de paiement");
  return { url: lu.data.data.paymentLink, notificationToken: lu.data.data.notificationToken };
}

// Notification envoyée par Papi : schéma volontairement PERMISSIF (un 400 ferait perdre un vrai paiement).
// null / absent → undefined (z.coerce.string() transformerait null en "null").
const texte = z.preprocess((v) => (v === null || v === undefined ? undefined : String(v)), z.string().optional());
export const notificationSchema = z
  .object({
    paymentStatus: texte,
    paymentReference: texte, // id Papi → referenceExterne (idempotence)
    merchantPaymentReference: texte, // notre reference (id du paiement)
    notificationToken: texte,
    amount: z.preprocess((v) => (v === null || v === undefined ? undefined : Number(v)), z.number().optional()),
    currency: texte,
    paymentMethod: texte,
    message: texte,
  })
  .passthrough();
export type NotificationPapi = z.infer<typeof notificationSchema>;

export type IssuePapi = "succes" | "echec" | "en_attente" | "inconnue";
export function lireStatut(statut: string | undefined): IssuePapi {
  const s = (statut ?? "").toUpperCase();
  if (["SUCCESS", "PAID", "COMPLETED"].includes(s)) return "succes";
  if (["FAILED", "CANCELLED", "EXPIRED"].includes(s)) return "echec";
  if (s === "PENDING") return "en_attente";
  return "inconnue";
}

export function lireMethode(m: string | undefined): "MVOLA" | "ORANGE_MONEY" | "AIRTEL_MONEY" | "CARTE" | null {
  switch ((m ?? "").toUpperCase()) {
    case "MVOLA": return "MVOLA";
    case "AIRTEL_MONEY": case "ARTEL_MONEY": return "AIRTEL_MONEY";
    case "ORANGE_MONEY": return "ORANGE_MONEY";
    case "BRED": case "CARD": case "CARTE": case "VISA": case "MASTERCARD": return "CARTE";
    default: return null;
  }
}
