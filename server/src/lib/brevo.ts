// Client Brevo (emails transactionnels). RG18 : un échec d'email ne bloque JAMAIS l'opération métier.
import { env } from "../config/env.js";

export type Email = { to: string; nom?: string; objet: string; html: string };

export async function envoyerEmail(e: Email): Promise<boolean> {
  if (!env.BREVO_API_KEY) {
    // Mode développement : pas de clé → l'email est affiché dans la console.
    console.info(`[email simulé] à ${e.to} — ${e.objet}`);
    return true;
  }
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json", "api-key": env.BREVO_API_KEY },
      body: JSON.stringify({
        sender: { email: env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME },
        to: [{ email: e.to, ...(e.nom ? { name: e.nom } : {}) }],
        subject: e.objet,
        htmlContent: e.html,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) console.error("Brevo a refusé l'email", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.error("Brevo injoignable", err);
    return false;
  }
}

// Envoi « fire and forget » : utilisé après une opération métier déjà enregistrée.
export const envoyerSansAttendre = (e: Email) => void envoyerEmail(e);

// Gabarit HTML minimal commun à tous les emails
export const gabarit = (titre: string, corps: string, universite = "UniMada") => `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:8px">
  <div style="background:#1e3a8a;color:#fff;padding:14px 18px;border-radius:8px 8px 0 0"><b>${universite}</b></div>
  <div style="padding:18px"><h2 style="margin-top:0;color:#1e3a8a">${titre}</h2>${corps}</div>
  <div style="padding:10px 18px;color:#6b7280;font-size:12px">Message envoyé par la plateforme UniMada.</div>
</div>`;
