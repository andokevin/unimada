import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import {
  compterDestinataires, envoyerCampagne, useCampagnes, useConcoursCiblables, type CibleCampagne, type SaisieCible,
} from "../../api/communication";
import type { Niveau } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Champ, ZoneTexte } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation } from "../../composants/Modale";
import { Select } from "../../composants/Select";
import { Tableau } from "../../composants/Tableau";
import { NIVEAUX, useOptionsParcours } from "../../composants/communication/FormulairePublication";
import { formaterDateHeure } from "../../utils/format";

const CIBLES = [
  { valeur: "ETUDIANTS", libelle: "Étudiants inscrits" },
  { valeur: "CANDIDATS_CONCOURS", libelle: "Candidats d'un concours" },
  { valeur: "ADMIS_CONCOURS", libelle: "Admis d'un concours" },
];
const LIBELLE_CIBLE: Record<CibleCampagne, string> = { ETUDIANTS: "Étudiants", CANDIDATS_CONCOURS: "Candidats", ADMIS_CONCOURS: "Admis" };

// UC17 — email groupé : cible → nombre de destinataires → objet et message → confirmation → envoi ; historique
export default function PageEmails() {
  const client = useQueryClient();
  const historique = useCampagnes();
  const parcours = useOptionsParcours();
  const concours = useConcoursCiblables();
  const [cible, setCible] = useState({ cible: "ETUDIANTS" as CibleCampagne, concoursId: "", parcoursId: "", niveau: "" });
  const [nombre, setNombre] = useState<number | null>(null);
  const [comptage, setComptage] = useState(false);
  const [objet, setObjet] = useState("");
  const [message, setMessage] = useState("");
  const [confirmer, setConfirmer] = useState(false);
  const [retour, setRetour] = useState<{ type: "succes" | "erreur" | "attention"; texte: string } | null>(null);

  const saisie: SaisieCible = cible.cible === "ETUDIANTS"
    ? { cible: "ETUDIANTS", parcoursId: cible.parcoursId || undefined, niveau: (cible.niveau as Niveau) || undefined }
    : { cible: cible.cible, concoursId: cible.concoursId || undefined };
  const cibleComplete = cible.cible === "ETUDIANTS" || !!cible.concoursId;

  // Étape 2 : nombre de destinataires, recalculé à chaque changement de cible
  useEffect(() => {
    setNombre(null);
    if (!cibleComplete) return;
    let annule = false;
    setComptage(true);
    compterDestinataires(saisie)
      .then((r) => !annule && setNombre(r.nombre))
      .catch((e) => !annule && setRetour({ type: "erreur", texte: messageErreur(e) }))
      .finally(() => !annule && setComptage(false));
    return () => { annule = true; };
  }, [cible.cible, cible.concoursId, cible.parcoursId, cible.niveau]);

  const maj = (k: keyof typeof cible) => (e: { target: { value: string } }) => setCible((v) => ({ ...v, [k]: e.target.value }));
  const pret = cibleComplete && !!nombre && objet.trim().length >= 3 && message.trim().length >= 5;

  return (
    <>
      <EnTetePage titre="Emails groupés" sousTitre="Envoi via Brevo par lots de 50, dans la limite de 300 emails par jour" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <Carte titre="Nouvel envoi" icone="email">
          <div className="flex flex-col gap-4">
            {retour && <Alerte type={retour.type}>{retour.texte}</Alerte>}
            <section className="flex flex-col gap-3">
              <p className="text-label-md uppercase tracking-wider text-on-surface-variant">1. Destinataires</p>
              <Select label="Cible" options={CIBLES} value={cible.cible} onChange={maj("cible")} />
              {cible.cible === "ETUDIANTS" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select label="Parcours" placeholder="Tous les parcours" options={parcours} value={cible.parcoursId} onChange={maj("parcoursId")} />
                  <Select label="Niveau" placeholder="Tous les niveaux" options={NIVEAUX} value={cible.niveau} onChange={maj("niveau")} />
                </div>
              ) : (
                <Select label="Concours" required placeholder="Choisir un concours" options={concours.options} value={cible.concoursId} onChange={maj("concoursId")}
                  aide={concours.partiel ? "Seuls les concours ouverts sont proposés pour votre rôle." : undefined} />
              )}
              <div className={`rounded-lg px-4 py-3 text-label-lg ${nombre ? "bg-surface-low text-secondary" : "bg-surface-low text-on-surface-variant"}`} aria-live="polite">
                {!cibleComplete ? "Choisissez un concours pour compter les destinataires."
                  : comptage ? "Calcul du nombre de destinataires…"
                  : nombre === 0 ? "Aucun destinataire pour cette cible : envoi impossible."
                  : nombre !== null ? <><span className="tnum">{nombre}</span> destinataire(s)</> : "—"}
              </div>
            </section>
            <section className="flex flex-col gap-3">
              <p className="text-label-md uppercase tracking-wider text-on-surface-variant">2. Message</p>
              <Champ label="Objet" required maxLength={200} value={objet} onChange={(e) => setObjet(e.target.value)} />
              <ZoneTexte label="Message" required rows={7} value={message} onChange={(e) => setMessage(e.target.value)} aide="« Bonjour <prénom>, » est ajouté automatiquement en début de message." />
            </section>
            <Bouton taille="lg" icone="email" disabled={!pret} onClick={() => setConfirmer(true)}>
              Envoyer{nombre ? ` à ${nombre} destinataire(s)` : ""}
            </Bouton>
          </div>
        </Carte>

        <Carte titre="Historique des envois" icone="calendrier" sansPadding>
          {historique.isPending ? <Chargement /> : historique.error ? <div className="p-4"><ErreurChargement erreur={historique.error} reessayer={historique.refetch} /></div> : (
            <Tableau
              lignes={historique.data}
              cleLigne={(c) => c.id}
              vide="Aucun email groupé envoyé"
              colonnes={[
                { cle: "date", titre: "Date", rendu: (c) => <span className="text-body-sm tnum">{formaterDateHeure(c.envoyeeLe)}</span> },
                { cle: "objet", titre: "Objet", rendu: (c) => <span><span className="font-semibold">{c.objet}</span><span className="block text-body-sm text-on-surface-variant">{LIBELLE_CIBLE[c.cible]}</span></span> },
                { cle: "compteurs", titre: "Envoyés / échecs", alignement: "droite", rendu: (c) => (
                  <span className="tnum"><span className="text-succes">{c.nbEnvoyes}</span> / <span className={c.nbEchecs ? "text-danger font-semibold" : ""}>{c.nbEchecs}</span> <span className="text-on-surface-variant">sur {c.nbDestinataires}</span></span>
                ) },
                { cle: "statut", titre: "Statut", rendu: (c) => <BadgeStatut statut={c.statut} /> },
              ]}
            />
          )}
        </Carte>
      </div>

      {confirmer && (
        <Confirmation titre="Confirmer l'envoi" libelle="Envoyer maintenant"
          message={<>L'email « {objet.trim()} » va être envoyé à <strong>{nombre}</strong> destinataire(s). L'envoi peut prendre quelques instants.</>}
          onConfirmer={async () => {
            const c = await envoyerCampagne({ ...saisie, objet: objet.trim(), message: message.trim() });
            setRetour(c.nbEchecs
              ? { type: "attention", texte: `${c.nbEnvoyes} email(s) envoyé(s), ${c.nbEchecs} échec(s) (quota Brevo atteint ?).` }
              : { type: "succes", texte: `${c.nbEnvoyes} email(s) envoyé(s).` });
            setObjet("");
            setMessage("");
            await client.invalidateQueries({ queryKey: ["com", "campagnes"] });
          }}
          onFermer={() => setConfirmer(false)} />
      )}
    </>
  );
}
