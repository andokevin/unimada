import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { DELAI_MAX_MS, INTERVALLE_MS, lireEtatPaiement, signalerRetourUneFois } from "../../api/paiements";
import type { EtatPaiement } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { Bouton, LienBouton, Spinner } from "../../composants/Bouton";
import { BoutonPayer } from "../../composants/BoutonPayer";
import { LigneInfo } from "../../composants/Carte";
import { ErreurChargement } from "../../composants/Chargement";
import { Icone, type NomIcone } from "../../composants/Icone";
import { formaterAr } from "../../utils/format";

type Phase = "attente" | "reussi" | "echec" | "delai";

// UC08 (étapes 7 à 9) — page de retour depuis Papi.
// La redirection ne prouve RIEN (RG13) : seul le statut lu sur le serveur, mis à jour par la notification Papi, compte.
export default function PageRetourPaiement() {
  const [params] = useSearchParams();
  const id = params.get("paiement") ?? "";
  const [signale, setSignale] = useState(false);
  const [debut, setDebut] = useState(() => Date.now());
  const [maintenant, setMaintenant] = useState(() => Date.now());

  useEffect(() => {
    if (!id) return;
    signalerRetourUneFois(id).finally(() => setSignale(true));
  }, [id]);

  const ecoule = maintenant - debut;
  const requete = useQuery({
    queryKey: ["paiement", id],
    queryFn: () => lireEtatPaiement(id),
    enabled: !!id && signale,
    retry: 1,
    refetchInterval: (q) => (q.state.data?.statut === "EN_ATTENTE" || !q.state.data) && Date.now() - debut < DELAI_MAX_MS ? INTERVALLE_MS : false,
  });
  const p = requete.data;
  const enAttente = !p || p.statut === "EN_ATTENTE";

  // Horloge du compte à rebours (s'arrête dès que le statut est définitif ou le délai dépassé)
  useEffect(() => {
    if (!enAttente || ecoule >= DELAI_MAX_MS) return;
    const t = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => clearInterval(t);
  }, [enAttente, ecoule]);

  if (!id) return <Alerte type="erreur" titre="Lien de retour incomplet">Ouvrez votre espace pour suivre vos paiements.</Alerte>;
  if (requete.error && !p) return <ErreurChargement erreur={requete.error} reessayer={() => requete.refetch()} />;

  const phase: Phase = p?.statut === "REUSSI" ? "reussi"
    : p && ["ECHOUE", "ANOMALIE", "REMBOURSE"].includes(p.statut) ? "echec"
    : ecoule >= DELAI_MAX_MS ? "delai" : "attente";

  function actualiser() {
    const t = Date.now();
    setDebut(t);
    setMaintenant(t);
    requete.refetch();
  }

  return (
    <div className="flex flex-col gap-4">
      <Onglets phase={phase} />
      {phase === "attente" && (
        <Panneau icone="paiement" anneau={<Spinner taille={96} />} titre="Vérification du paiement Mobile Money…">
          <Operateurs />
          <p className="text-body-md text-on-surface-variant">
            En attente de la confirmation de l'opérateur. Si une invite USSD s'affiche sur votre téléphone, validez-la avec votre code secret.
          </p>
          <p className="w-full bg-surface-low rounded-lg py-3 text-label-lg text-primary tnum">
            Temps restant estimé : {Math.max(0, Math.ceil((DELAI_MAX_MS - ecoule) / 1000))} s
          </p>
          <Bouton taille="lg" pleineLargeur icone="actualiser" onClick={() => requete.refetch()} chargement={requete.isFetching}>Actualiser le statut</Bouton>
          <p className="text-body-sm text-on-surface-variant inline-flex items-center gap-1"><Icone nom="cadenas" taille={14} /> Ne quittez pas cette page pendant le traitement.</p>
        </Panneau>
      )}
      {phase === "reussi" && p && (
        <Panneau icone="succes" ton="succes" titre="Paiement réussi">
          <p className="text-body-md text-on-surface-variant">Votre paiement a été confirmé par l'opérateur. Un reçu vous a aussi été envoyé par email.</p>
          <Recapitulatif p={p} />
          {p.recuId && <LienBouton to={`/espace/documents/${p.recuId}`} taille="lg" pleineLargeur icone="document">Voir mon reçu</LienBouton>}
          <LienBouton to="/espace" variante="secondaire" taille="lg" pleineLargeur icone="personne">Aller à mon espace</LienBouton>
        </Panneau>
      )}
      {phase === "echec" && p && (
        <Panneau icone="erreur" ton="danger" titre={p.statut === "ECHOUE" ? "Paiement non abouti" : "Paiement à vérifier"}>
          {p.statut === "ECHOUE" ? (
            <p className="text-body-md text-on-surface-variant">Le paiement a été refusé ou annulé. Aucun montant n'a été validé. Vous pouvez réessayer.</p>
          ) : (
            <p className="text-body-md text-on-surface-variant">
              Le montant reçu ne correspond pas au montant attendu, ou ce dossier était déjà payé. Le service de scolarité
              va vérifier et vous rembourser si nécessaire. Ne payez pas une deuxième fois.
            </p>
          )}
          <Recapitulatif p={p} />
          {p.statut === "ECHOUE" && (
            <BoutonPayer
              libelle="Réessayer le paiement"
              cible={p.candidatureId ? { candidatureId: p.candidatureId } : { inscriptionId: p.inscriptionId! }}
            />
          )}
          <LienBouton to="/espace" variante="secondaire" taille="lg" pleineLargeur icone="personne">Aller à mon espace</LienBouton>
        </Panneau>
      )}
      {phase === "delai" && (
        <Panneau icone="calendrier" ton="alerte" titre="Confirmation en cours">
          <p className="text-body-md text-on-surface-variant">
            L'opérateur n'a pas encore confirmé votre paiement. Pas d'inquiétude : dès la confirmation, votre dossier sera mis à jour
            et <strong>vous recevrez un email</strong>. Ne payez pas une deuxième fois.
          </p>
          <Bouton taille="lg" pleineLargeur icone="actualiser" onClick={actualiser}>Vérifier à nouveau</Bouton>
          <LienBouton to="/espace" variante="secondaire" taille="lg" pleineLargeur icone="personne">Aller à mon espace</LienBouton>
        </Panneau>
      )}
      {phase === "attente" && (
        <Alerte type="info" titre="Invite USSD non reçue ?">
          Ouvrez le menu Mobile Money de votre opérateur et consultez les demandes de paiement en attente.
        </Alerte>
      )}
    </div>
  );
}

function Onglets({ phase }: { phase: Phase }) {
  const items: { cle: Phase[]; libelle: string; icone: NomIcone; actif: string }[] = [
    { cle: ["attente", "delai"], libelle: "En cours", icone: "calendrier", actif: "bg-primary text-white" },
    { cle: ["reussi"], libelle: "Réussi", icone: "succes", actif: "bg-succes text-white" },
    { cle: ["echec"], libelle: "Échec", icone: "erreur", actif: "bg-danger text-white" },
  ];
  return (
    <div className="grid grid-cols-3 gap-1 bg-surface-container rounded-xl p-1" aria-label="Étapes du paiement">
      {items.map((it, i) => (
        <span key={it.libelle} aria-current={it.cle.includes(phase) ? "step" : undefined}
          className={`flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg text-label-md ${it.cle.includes(phase) ? it.actif : "text-on-surface-variant"}`}>
          <Icone nom={it.icone} taille={16} /> {i + 1}. {it.libelle}
        </span>
      ))}
    </div>
  );
}

function Panneau({ icone, titre, ton = "primaire", anneau, children }: { icone: NomIcone; titre: string; ton?: "primaire" | "succes" | "danger" | "alerte"; anneau?: ReactNode; children: ReactNode }) {
  const couleur = { primaire: "text-primary bg-primary-clair", succes: "text-succes bg-succes-fond", danger: "text-danger bg-danger-fond", alerte: "text-alerte bg-alerte-fond" }[ton];
  return (
    <section className="bg-white rounded-xl border border-bordure shadow-carte p-5 flex flex-col items-center text-center gap-3">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {anneau && <span className="absolute inset-0 text-primary/40">{anneau}</span>}
        <span className={`w-16 h-16 rounded-full flex items-center justify-center ${couleur}`}><Icone nom={icone} taille={32} /></span>
      </div>
      <h1 className="text-headline-md text-on-surface">{titre}</h1>
      {children}
    </section>
  );
}

function Recapitulatif({ p }: { p: EtatPaiement }) {
  return (
    <div className="w-full text-left bg-surface-low rounded-lg px-3">
      <LigneInfo libelle="Objet" valeur={p.objet === "FRAIS_CONCOURS" ? "Frais de concours" : "Frais d'inscription"} />
      <LigneInfo libelle="Montant" valeur={formaterAr(p.montant)} />
    </div>
  );
}

function Operateurs() {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      <span className="bg-mvola text-black text-label-sm font-bold px-2 py-0.5 rounded">MVola</span>
      <span className="bg-orange text-white text-label-sm font-bold px-2 py-0.5 rounded">Orange Money</span>
      <span className="bg-airtel text-white text-label-sm font-bold px-2 py-0.5 rounded">Airtel Money</span>
    </div>
  );
}
