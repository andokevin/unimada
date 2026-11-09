import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ErreurApi, messageErreur } from "../../api/client";
import { deposerCandidature } from "../../api/public";
import type { ReponseCandidature } from "../../api/types";
import { useAuth } from "../../contexte/Auth";
import { Alerte } from "../Alerte";
import { Bouton } from "../Bouton";
import { Champ } from "../Champ";
import { Icone } from "../Icone";
import { Select } from "../Select";

const SERIES = ["A1", "A2", "C", "D", "L", "OSE", "S", "Technique"].map((s) => ({ valeur: s, libelle: `Série ${s}` }));
const ANNEE = new Date().getFullYear();
const ANNEES = Array.from({ length: 12 }, (_, i) => String(ANNEE - i)).map((a) => ({ valeur: a, libelle: a }));
const TEL = /^0(32|33|34|37|38)\d{7}$/;

type Brouillon = { nom: string; prenom: string; dateNaissance: string; telephone: string; email: string; serieBac: string; anneeBac: string };
const VIDE: Brouillon = { nom: "", prenom: "", dateNaissance: "", telephone: "", email: "", serieBac: "", anneeBac: String(ANNEE) };

interface Props {
  slug: string;
  concoursId: string;
  frais: number;
  onDepose: (r: ReponseCandidature) => void;
}

// UC07 — étape 1 « Identité & contact », étape 2 « Bac & compte ». Brouillon sauvegardé localement (coupures 3G),
// sans jamais stocker le mot de passe.
export function FormulaireCandidature({ slug, concoursId, frais, onDepose }: Props) {
  const { utilisateur, ouvrirSession } = useAuth();
  const cle = `unimada.brouillon.${concoursId}`;
  const [d, setD] = useState<Brouillon>(() => {
    try { return { ...VIDE, ...JSON.parse(localStorage.getItem(cle) ?? "{}") }; } catch { return VIDE; }
  });
  const [etape, setEtape] = useState<1 | 2>(1);
  const [mdp, setMdp] = useState({ motDePasse: "", confirmation: "" });
  const [honneur, setHonneur] = useState(false);
  const [erreur, setErreur] = useState<{ message: string; compteExistant?: boolean } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const haut = useRef<HTMLDivElement>(null);

  // Pré-remplissage pour un candidat déjà connecté
  useEffect(() => {
    if (utilisateur?.role === "CANDIDAT" || utilisateur?.role === "ETUDIANT") {
      setD((v) => ({
        ...v, nom: v.nom || utilisateur.nom, prenom: v.prenom || utilisateur.prenom, email: v.email || utilisateur.email,
        telephone: v.telephone || (utilisateur.telephone ?? ""), dateNaissance: v.dateNaissance || (utilisateur.dateNaissance ?? ""),
      }));
    }
  }, [utilisateur]);

  useEffect(() => {
    try { localStorage.setItem(cle, JSON.stringify(d)); } catch { /* stockage indisponible */ }
  }, [cle, d]);

  const maj = (k: keyof Brouillon) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [k]: e.target.value }));
  const tel = d.telephone.replace(/\s/g, "");
  const telInvalide = d.telephone !== "" && !TEL.test(tel);

  function allerEtape(n: 1 | 2) {
    setEtape(n);
    haut.current?.scrollIntoView({ behavior: "smooth" });
  }

  function suivant(e: FormEvent) {
    e.preventDefault();
    if (telInvalide) return;
    allerEtape(2);
  }

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (mdp.motDePasse.length < 8) return setErreur({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    if (mdp.motDePasse !== mdp.confirmation) return setErreur({ message: "Les deux mots de passe ne correspondent pas." });
    setEnvoi(true);
    try {
      const r = await deposerCandidature(slug, concoursId, {
        nom: d.nom.trim(), prenom: d.prenom.trim(), dateNaissance: d.dateNaissance, email: d.email.trim(), telephone: tel,
        motDePasse: mdp.motDePasse, serieBac: d.serieBac, anneeBac: Number(d.anneeBac),
      });
      await ouvrirSession(r.jeton); // le candidat est désormais connecté
      try { localStorage.removeItem(cle); } catch { /* rien */ }
      onDepose(r);
    } catch (err) {
      setErreur({ message: messageErreur(err), compteExistant: err instanceof ErreurApi && err.statut === 409 });
      setEnvoi(false);
    }
  }

  return (
    <div ref={haut} className="flex flex-col gap-4 scroll-mt-20">
      <Etapes etape={etape} onClic={(n) => n === 1 && allerEtape(1)} />

      {etape === 1 ? (
        <form onSubmit={suivant} className="flex flex-col gap-3">
          <TitreEtape icone="personne" titre="1. Identité du candidat" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Champ label="Nom" required autoComplete="family-name" value={d.nom} onChange={maj("nom")} placeholder="ex : RAKOTOARISOA" />
            <Champ label="Prénoms" required autoComplete="given-name" value={d.prenom} onChange={maj("prenom")} placeholder="ex : Jean Luc" />
          </div>
          <Champ label="Date de naissance" type="date" required value={d.dateNaissance} onChange={maj("dateNaissance")} max={`${ANNEE - 14}-12-31`} />
          <Champ
            label="Téléphone (Mobile Money)" type="tel" inputMode="numeric" required autoComplete="tel"
            value={d.telephone} onChange={maj("telephone")} placeholder="034 12 345 67"
            erreur={telInvalide ? "Numéro malgache à 10 chiffres : 032, 033, 034, 037 ou 038." : null}
          />
          <Champ label="Adresse email" type="email" inputMode="email" required autoComplete="email" value={d.email} onChange={maj("email")} placeholder="jean.luc@exemple.mg" aide="Vous y recevrez la confirmation, le reçu et les résultats." />
          <Bouton type="submit" taille="lg" pleineLargeur iconeApres="flecheDroite">Continuer vers le baccalauréat</Bouton>
        </form>
      ) : (
        <form onSubmit={soumettre} className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <TitreEtape icone="diplome" titre="2. Baccalauréat & compte" />
            <button type="button" onClick={() => allerEtape(1)} className="text-label-md text-secondary min-h-[44px] px-1">Modifier l'étape 1</button>
          </div>
          {erreur && (
            <Alerte type="erreur" action={erreur.compteExistant && (
              <Link to="/connexion" state={{ depuis: `/u/${slug}/concours/${concoursId}` }} className="text-label-lg text-secondary underline">Se connecter</Link>
            )}>
              {erreur.message}
            </Alerte>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Série du baccalauréat" required options={SERIES} placeholder="Sélectionner la série" value={d.serieBac} onChange={maj("serieBac")} />
            <Select label="Année d'obtention" required options={ANNEES} value={d.anneeBac} onChange={maj("anneeBac")} />
          </div>
          <div className="bg-surface-container rounded-xl p-4 flex flex-col gap-3">
            <p className="flex items-center gap-2 text-label-lg"><Icone nom="cadenas" className="text-secondary" /> Identifiants de « Mon espace »</p>
            <p className="text-body-sm text-on-surface-variant">
              Ce mot de passe vous permettra de suivre votre dossier, de payer et de consulter vos résultats.
              Si vous avez déjà un compte, saisissez son mot de passe.
            </p>
            <Champ label="Mot de passe" type="password" required minLength={8} autoComplete="new-password" value={mdp.motDePasse} onChange={(e) => setMdp((v) => ({ ...v, motDePasse: e.target.value }))} aide="8 caractères minimum" />
            <Champ label="Confirmer le mot de passe" type="password" required minLength={8} autoComplete="new-password" value={mdp.confirmation} onChange={(e) => setMdp((v) => ({ ...v, confirmation: e.target.value }))} />
          </div>
          <label className="flex items-start gap-3 bg-surface-lowest border border-bordure rounded-lg p-3 cursor-pointer">
            <input type="checkbox" required checked={honneur} onChange={(e) => setHonneur(e.target.checked)} className="mt-0.5 w-5 h-5 accent-secondary shrink-0" />
            <span className="text-body-sm">Je certifie sur l'honneur l'exactitude des informations fournies. Toute fausse déclaration annule la candidature.</span>
          </label>
          <Bouton type="submit" taille="lg" pleineLargeur icone="coche" chargement={envoi}>Valider ma candidature</Bouton>
          <p className="text-body-sm text-on-surface-variant text-center">
            Étapes suivantes : dépôt des pièces justificatives, puis paiement des frais ({frais.toLocaleString("fr-FR")} Ar) par Mobile Money.
          </p>
        </form>
      )}
    </div>
  );
}

function TitreEtape({ icone, titre }: { icone: "personne" | "diplome"; titre: string }) {
  return (
    <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
      <Icone nom={icone} className="text-secondary" /> {titre}
    </h2>
  );
}

/** Indicateur d'étapes de la maquette (2 onglets + barre de progression). */
export function Etapes({ etape, onClic }: { etape: number; onClic?: (n: 1 | 2) => void }) {
  const items = [{ n: 1 as const, titre: "Identité & contact" }, { n: 2 as const, titre: "Bac & compte" }];
  return (
    <div className="bg-surface-low rounded-xl p-2">
      <div className="grid grid-cols-2 gap-1">
        {items.map((it) => {
          const actif = it.n === etape;
          const fait = it.n < etape;
          return (
            <button key={it.n} type="button" onClick={() => onClic?.(it.n)}
              className={`flex items-center gap-2 p-2 rounded-lg text-left min-h-[44px] ${actif ? "bg-surface-lowest text-secondary shadow-carte" : fait ? "text-succes" : "text-on-surface-variant"}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-label-md shrink-0 ${actif ? "bg-secondary text-white" : fait ? "bg-succes text-white" : "bg-surface-highest"}`}>
                {fait ? <Icone nom="coche" taille={16} /> : it.n}
              </span>
              <span className="min-w-0">
                <span className="block text-label-sm uppercase tracking-wider text-outline">Partie {it.n}</span>
                <span className="block text-label-md truncate">{it.titre}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="w-full bg-surface-highest h-1.5 rounded-full mt-2 overflow-hidden">
        <div className="bg-secondary h-full transition-all" style={{ width: etape >= 2 ? "100%" : "50%" }} />
      </div>
    </div>
  );
}
