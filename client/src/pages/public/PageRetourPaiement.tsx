import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { DELAI_MAX_MS, INTERVALLE_MS, lireEtatPaiement, signalerRetourUneFois } from "../../api/paiements";
import type { EtatPaiement } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { BadgeOperateur, BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton, LienBouton, Spinner } from "../../composants/Bouton";
import { BoutonPayer } from "../../composants/BoutonPayer";
import { ErreurChargement } from "../../composants/Chargement";
import { Icone, type NomIcone } from "../../composants/Icone";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { FilAriane, ModesPaiement } from "../../composants/vitrine/Elements";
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

  const enveloppe = (contenu: ReactNode) => (
    <Conteneur className="py-4 lg:py-8 flex flex-col gap-4 lg:gap-6">
      <FilAriane etapes={[{ libelle: "Accueil", vers: "/" }, { libelle: "Mon espace", vers: "/espace" }, { libelle: "Paiement" }]} />
      {contenu}
    </Conteneur>
  );
  if (!id) return enveloppe(<Alerte type="erreur" titre="Lien de retour incomplet">Ouvrez votre espace pour suivre vos paiements.</Alerte>);
  if (requete.error && !p) return enveloppe(<ErreurChargement erreur={requete.error} reessayer={() => requete.refetch()} />);

  const phase: Phase = p?.statut === "REUSSI" ? "reussi"
    : p && ["ECHOUE", "ANOMALIE", "REMBOURSE"].includes(p.statut) ? "echec"
    : ecoule >= DELAI_MAX_MS ? "delai" : "attente";

  function actualiser() {
    const t = Date.now();
    setDebut(t);
    setMaintenant(t);
    requete.refetch();
  }

  return enveloppe(
    <>
      <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container">Suivi de votre paiement</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          <Onglets phase={phase} />
          {phase === "attente" && (
            <Panneau icone="paiement" anneau titre="Vérification du paiement Mobile Money…">
              <ModesPaiementCentres />
              <p className="text-body-lg text-on-surface-variant max-w-xl">
                En attente de la confirmation de l'opérateur. Si une invite USSD s'affiche sur votre téléphone, validez-la avec votre code secret.
              </p>
              <p className="w-full max-w-md bg-surface-low rounded-lg py-3 text-label-lg text-secondary tnum inline-flex items-center justify-center gap-2">
                <Icone nom="calendrier" taille={18} /> Temps restant estimé : {Math.max(0, Math.ceil((DELAI_MAX_MS - ecoule) / 1000))} s
              </p>
              <Bouton taille="lg" icone="actualiser" className="w-full max-w-md" onClick={() => requete.refetch()} chargement={requete.isFetching}>Actualiser le statut</Bouton>
              <p className="text-body-sm text-on-surface-variant inline-flex items-center gap-1"><Icone nom="cadenas" taille={14} /> Ne quittez pas cette page pendant le traitement.</p>
            </Panneau>
          )}
          {phase === "reussi" && p && (
            <Panneau icone="succes" ton="succes" titre="Paiement réussi">
              <p className="text-body-lg text-on-surface-variant max-w-xl">Votre paiement a été confirmé par l'opérateur. Un reçu vous a aussi été envoyé par email.</p>
              <div className="w-full max-w-md flex flex-col gap-2">
                {p.recuId && <LienBouton to={`/espace/documents/${p.recuId}`} taille="lg" pleineLargeur icone="document">Voir mon reçu</LienBouton>}
                <LienBouton to="/espace" variante="secondaire" taille="lg" pleineLargeur icone="personne">Aller à mon espace</LienBouton>
              </div>
            </Panneau>
          )}
          {phase === "echec" && p && (
            <Panneau icone="erreur" ton="danger" titre={p.statut === "ECHOUE" ? "Paiement non abouti" : "Paiement à vérifier"}>
              {p.statut === "ECHOUE" ? (
                <p className="text-body-lg text-on-surface-variant max-w-xl">Le paiement a été refusé ou annulé. Aucun montant n'a été validé. Vous pouvez réessayer.</p>
              ) : (
                <p className="text-body-lg text-on-surface-variant max-w-xl">
                  Le montant reçu ne correspond pas au montant attendu, ou ce dossier était déjà payé. Le service de scolarité
                  va vérifier et vous rembourser si nécessaire. Ne payez pas une deuxième fois.
                </p>
              )}
              <div className="w-full max-w-md flex flex-col gap-2">
                {p.statut === "ECHOUE" && (
                  <BoutonPayer libelle="Réessayer le paiement" cible={p.candidatureId ? { candidatureId: p.candidatureId } : { inscriptionId: p.inscriptionId! }} />
                )}
                <LienBouton to="/espace" variante="secondaire" taille="lg" pleineLargeur icone="personne">Aller à mon espace</LienBouton>
              </div>
            </Panneau>
          )}
          {phase === "delai" && (
            <Panneau icone="calendrier" ton="alerte" titre="Confirmation en cours">
              <p className="text-body-lg text-on-surface-variant max-w-xl">
                L'opérateur n'a pas encore confirmé votre paiement. Pas d'inquiétude : dès la confirmation, votre dossier sera mis à jour
                et <strong>vous recevrez un email</strong>. Ne payez pas une deuxième fois.
              </p>
              <div className="w-full max-w-md flex flex-col gap-2">
                <Bouton taille="lg" pleineLargeur icone="actualiser" onClick={actualiser}>Vérifier à nouveau</Bouton>
                <LienBouton to="/espace" variante="secondaire" taille="lg" pleineLargeur icone="personne">Aller à mon espace</LienBouton>
              </div>
            </Panneau>
          )}
        </div>

        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[96px] flex flex-col gap-4" aria-label="Récapitulatif du paiement">
          <Recapitulatif p={p} id={id} />
          {phase === "attente" && (
            <Alerte type="info" titre="Invite USSD non reçue ?">
              Ouvrez le menu Mobile Money de votre opérateur et consultez les demandes de paiement en attente.
            </Alerte>
          )}
        </aside>
      </div>
    </>,
  );
}

function Onglets({ phase }: { phase: Phase }) {
  const items: { cle: Phase[]; libelle: string; icone: NomIcone; actif: string }[] = [
    { cle: ["attente", "delai"], libelle: "En cours", icone: "calendrier", actif: "bg-primary-container text-white" },
    { cle: ["reussi"], libelle: "Réussi", icone: "succes", actif: "bg-succes text-white" },
    { cle: ["echec"], libelle: "Échec", icone: "erreur", actif: "bg-danger text-white" },
  ];
  return (
    <ol className="grid grid-cols-3 gap-1 bg-surface-lowest border border-bordure rounded-xl p-1 shadow-carte" aria-label="Étapes du paiement">
      {items.map((it, i) => (
        <li key={it.libelle} aria-current={it.cle.includes(phase) ? "step" : undefined}
          className={`flex items-center justify-center gap-1.5 min-h-[44px] rounded-lg text-label-md ${it.cle.includes(phase) ? it.actif : "text-on-surface-variant"}`}>
          <Icone nom={it.icone} taille={16} /> {i + 1}. {it.libelle}
        </li>
      ))}
    </ol>
  );
}

function Panneau({ icone, titre, ton = "primaire", anneau, children }: { icone: NomIcone; titre: string; ton?: "primaire" | "succes" | "danger" | "alerte"; anneau?: boolean; children: ReactNode }) {
  const couleur = {
    primaire: "text-secondary bg-surface-low",
    succes: "text-succes bg-succes-fond",
    danger: "text-danger bg-danger-fond",
    alerte: "text-alerte bg-alerte-fond",
  }[ton];
  return (
    <section className="bg-surface-lowest rounded-xl border border-bordure shadow-carte px-4 py-8 lg:px-10 lg:py-12 flex flex-col items-center text-center gap-4" aria-live="polite">
      <div className="relative w-28 h-28 flex items-center justify-center">
        {anneau && <span className="absolute inset-0 text-secondary/40"><Spinner taille={112} /></span>}
        <span className={`w-20 h-20 rounded-full flex items-center justify-center ${couleur}`}><Icone nom={icone} taille={36} /></span>
      </div>
      <h2 className="text-headline-md lg:text-headline-lg text-primary-container">{titre}</h2>
      {children}
    </section>
  );
}

function ModesPaiementCentres() {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      <span className="bg-mvola text-black text-label-sm px-2.5 py-1 rounded-full">MVola</span>
      <span className="bg-orange text-white text-label-sm px-2.5 py-1 rounded-full">Orange Money</span>
      <span className="bg-airtel text-white text-label-sm px-2.5 py-1 rounded-full">Airtel Money</span>
    </div>
  );
}

function Recapitulatif({ p, id }: { p?: EtatPaiement; id: string }) {
  return (
    <section className="bg-surface-lowest rounded-xl border border-bordure shadow-carte overflow-hidden" aria-labelledby="titre-recap-paiement">
      <div className="bg-primary-container text-white p-4 lg:p-5">
        <p className="text-label-sm uppercase text-primary-fixe-dim">Récapitulatif du paiement</p>
        <h2 id="titre-recap-paiement" className="text-headline-sm text-white mt-0.5">
          {p ? (p.objet === "FRAIS_CONCOURS" ? "Frais de concours" : "Frais d'inscription") : "Chargement…"}
        </h2>
      </div>
      <dl className="p-4 lg:p-5 text-body-md">
        {[
          ["Montant", p ? <span className="font-titre text-headline-md text-primary-container tnum">{formaterAr(p.montant)}</span> : "…"],
          ["Statut", p ? <BadgeStatut statut={p.statut} /> : "…"],
          ["Opérateur", p?.methode ? <BadgeOperateur methode={p.methode} /> : "Choisi sur la page de paiement"],
          ["Référence", <span className="tnum text-body-sm break-all">{id.slice(0, 8).toUpperCase()}</span>],
        ].map(([l, v]) => (
          <div key={l as string} className="flex items-center justify-between gap-3 py-2.5 border-b border-bordure last:border-0">
            <dt className="text-on-surface-variant">{l}</dt>
            <dd className="text-right text-primary-container">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="px-4 pb-4 lg:px-5 lg:pb-5 flex flex-col gap-3">
        <ModesPaiement titre="Opérateurs acceptés :" />
        <p className="flex items-start gap-2 text-body-sm text-on-surface-variant">
          <Icone nom="cadenas" taille={16} className="text-tertiary-fonce mt-0.5" />
          Le paiement n'est validé qu'à réception de la confirmation de l'opérateur : revenir sur cette page ne suffit pas.
        </p>
      </div>
    </section>
  );
}
