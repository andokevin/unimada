import { useState, type FormEvent } from "react";
import { messageErreur } from "../../api/client";
import { poserQuestion } from "../../api/public";
import { Alerte } from "../Alerte";
import { Bouton } from "../Bouton";
import { Champ, ZoneTexte } from "../Champ";
import { Select } from "../Select";

const SUJETS = [
  "Concours et candidature",
  "Paiement des frais",
  "Formations et parcours",
  "Résultats",
  "Inscription administrative",
  "Autre demande",
].map((s) => ({ valeur: s, libelle: s }));

const VIDE = { nom: "", email: "", sujet: "", message: "" };

// UC19 — Poser une question à l'université (5 par heure et par adresse IP côté serveur)
export function FormulaireQuestion({ slug }: { slug: string }) {
  const [d, setD] = useState(VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);
  const maj = (cle: keyof typeof VIDE) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [cle]: e.target.value }));

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (d.message.trim().length < 10) return setErreur("Le message doit contenir au moins 10 caractères.");
    setEnvoi(true);
    try {
      await poserQuestion(slug, { nom: d.nom.trim(), email: d.email.trim(), sujet: d.sujet, message: d.message.trim() });
      setEnvoye(true);
      setD(VIDE);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  if (envoye) {
    return (
      <Alerte type="succes" titre="Votre question a été envoyée" action={<Bouton variante="secondaire" taille="sm" onClick={() => setEnvoye(false)}>Poser une autre question</Bouton>}>
        La réponse vous sera envoyée par email.
      </Alerte>
    );
  }

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-3">
      {erreur && <Alerte type="erreur">{erreur}</Alerte>}
      <Champ label="Nom complet" required minLength={2} maxLength={100} autoComplete="name" value={d.nom} onChange={maj("nom")} placeholder="ex : RAKOTO Jean" />
      <Champ label="Adresse email" type="email" required autoComplete="email" inputMode="email" value={d.email} onChange={maj("email")} placeholder="nom@exemple.mg" aide="La réponse vous sera envoyée à cette adresse." />
      <Select label="Sujet de votre demande" required options={SUJETS} placeholder="Sélectionnez un sujet" value={d.sujet} onChange={maj("sujet")} />
      <ZoneTexte label="Votre message" required minLength={10} maxLength={2000} rows={4} value={d.message} onChange={maj("message")} placeholder="Détaillez clairement votre question…" />
      <Bouton type="submit" taille="lg" pleineLargeur chargement={envoi} icone="email">Envoyer la question</Bouton>
    </form>
  );
}
