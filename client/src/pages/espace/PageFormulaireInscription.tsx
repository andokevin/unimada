import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { CLE_DOSSIER, creerInscription, useDossier } from "../../api/espace";
import type { SaisieFicheInscription } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { Bouton } from "../../composants/Bouton";
import { Champ, ZoneTexte } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Select } from "../../composants/Select";
import { Bloc, LienRetour, TitreSection } from "../../composants/vitrine/Elements";

type Saisie = Omit<SaisieFicheInscription, "candidatureId" | "sexe"> & { sexe: "" | "M" | "F" };
const VIDE: Saisie = { sexe: "", lieuNaissance: "", nationalite: "Malagasy", nomPere: "", nomMere: "", etablissementOrigine: "", adresse: "", contactUrgence: "" };

// UC11 (étape 2) — fiche d'inscription du candidat admis
export default function PageFormulaireInscription() {
  const { cid = "" } = useParams();
  const { data, isPending, error, refetch } = useDossier();
  const client = useQueryClient();
  const naviguer = useNavigate();
  const [d, setD] = useState<Saisie>(VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;
  const c = data.candidatures.find((x) => x.id === cid);
  const existante = data.inscriptions.find((i) => i.candidatureId === cid);
  if (existante) return <Navigate to={`/espace/inscriptions/${existante.id}`} replace />; // UC11 1a : reprise
  if (!c || c.statut !== "ADMIS" || c.statutConcours !== "RESULTATS_PUBLIES") {
    return <Alerte type="attention" titre="Inscription impossible">Seul un candidat admis, après publication des résultats, peut s'inscrire.</Alerte>;
  }

  const maj = (k: keyof Saisie) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [k]: e.target.value }));

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    if (!d.sexe) return setErreur("Indiquez votre sexe.");
    setErreur(null);
    setEnvoi(true);
    try {
      const i = await creerInscription({
        candidatureId: cid, sexe: d.sexe, lieuNaissance: d.lieuNaissance.trim(), nationalite: d.nationalite.trim(),
        nomPere: d.nomPere?.trim() || undefined, nomMere: d.nomMere?.trim() || undefined,
        etablissementOrigine: d.etablissementOrigine.trim(), adresse: d.adresse.trim(), contactUrgence: d.contactUrgence.trim(),
      });
      await client.invalidateQueries({ queryKey: CLE_DOSSIER });
      naviguer(`/espace/inscriptions/${i.id}`, { replace: true });
    } catch (err) {
      setErreur(messageErreur(err));
      setEnvoi(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <LienRetour vers="/espace">Mon espace</LienRetour>
        <h1 className="text-headline-lg">Fiche d'inscription</h1>
        <p className="text-body-md text-on-surface-variant">{c.concours} · frais d'inscription {c.fraisInscription.toLocaleString("fr-FR")} Ar</p>
      </div>
      <form onSubmit={soumettre} className="flex flex-col gap-4">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <Bloc className="flex flex-col gap-3">
          <TitreSection icone="personne" titre="État civil" />
          <Select label="Sexe" required placeholder="Sélectionner" value={d.sexe} onChange={maj("sexe")}
            options={[{ valeur: "M", libelle: "Masculin" }, { valeur: "F", libelle: "Féminin" }]} />
          <Champ label="Lieu de naissance" required minLength={2} value={d.lieuNaissance} onChange={maj("lieuNaissance")} placeholder="ex : Fianarantsoa" />
          <Champ label="Nationalité" required minLength={2} value={d.nationalite} onChange={maj("nationalite")} />
          <Champ label="Nom du père" value={d.nomPere} onChange={maj("nomPere")} aide="Facultatif" />
          <Champ label="Nom de la mère" value={d.nomMere} onChange={maj("nomMere")} aide="Facultatif" />
        </Bloc>
        <Bloc className="flex flex-col gap-3">
          <TitreSection icone="lieu" titre="Parcours et coordonnées" />
          <Champ label="Établissement d'origine" required minLength={2} value={d.etablissementOrigine} onChange={maj("etablissementOrigine")} placeholder="ex : Lycée Raherivelo Ramamonjy" />
          <ZoneTexte label="Adresse" required minLength={5} rows={2} value={d.adresse} onChange={maj("adresse")} placeholder="Lot, quartier, ville" />
          <Champ label="Personne à contacter en cas d'urgence" required minLength={5} value={d.contactUrgence} onChange={maj("contactUrgence")} placeholder="Nom, lien de parenté et téléphone" />
        </Bloc>
        <Bouton type="submit" taille="lg" pleineLargeur icone="coche" chargement={envoi}>Enregistrer ma fiche</Bouton>
        <p className="text-body-sm text-on-surface-variant text-center">Vous pourrez ensuite imprimer la fiche, la signer et la déposer avec votre photo d'identité.</p>
      </form>
    </div>
  );
}
