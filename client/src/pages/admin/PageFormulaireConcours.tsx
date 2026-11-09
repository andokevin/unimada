import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { creerConcours, modifierConcours, useListeConcours, useStructure, type SaisieConcours } from "../../api/scolarite";
import { Alerte } from "../../composants/Alerte";
import { Bouton, LienBouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Champ, ZoneTexte } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Select } from "../../composants/Select";

const ANNEE = new Date().getFullYear();
type Saisie = Record<keyof SaisieConcours, string>;
const VIDE: Saisie = {
  titre: "", description: "", parcoursId: "", niveau: "L1", anneeUniversitaire: `${ANNEE}-${ANNEE + 1}`, nbPlaces: "",
  dateOuverture: "", dateCloture: "", dateEpreuve: "", fraisConcours: "", fraisInscription: "",
};

// UC05 — créer ou modifier (brouillon) un concours
export default function PageFormulaireConcours() {
  const { id } = useParams();
  const liste = useListeConcours();
  const structure = useStructure();
  if (liste.isPending || structure.isPending) return <Chargement />;
  if (liste.error || structure.error) return <ErreurChargement erreur={liste.error ?? structure.error} reessayer={() => { liste.refetch(); structure.refetch(); }} />;
  const existant = id ? liste.data.find((c) => c.id === id) : undefined;
  if (id && (!existant || existant.statut !== "BROUILLON")) return <Navigate to="/admin/concours" replace />;
  const initial: Saisie = existant
    ? { ...VIDE, ...Object.fromEntries(Object.keys(VIDE).map((k) => [k, String(existant[k as keyof SaisieConcours] ?? "")])) }
    : VIDE;
  const parcours = structure.data.mentions.flatMap((m) => m.parcours.map((p) => ({ valeur: p.id, libelle: `${m.nom} — ${p.nom}` })));
  return <Formulaire id={id} initial={initial} parcours={parcours} />;
}

function Formulaire({ id, initial, parcours }: { id?: string; initial: Saisie; parcours: { valeur: string; libelle: string }[] }) {
  const [d, setD] = useState(initial);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const client = useQueryClient();
  const naviguer = useNavigate();
  const maj = (k: keyof Saisie) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [k]: e.target.value }));

  // Contrôles RG05 / RG06 avant envoi (le serveur les refait)
  const datesKo = d.dateOuverture && d.dateCloture && d.dateEpreuve && !(d.dateOuverture < d.dateCloture && d.dateCloture < d.dateEpreuve);

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    if (datesKo) return setErreur("Les dates doivent respecter : ouverture < clôture < épreuve.");
    setErreur(null);
    setEnvoi(true);
    const saisie: SaisieConcours = {
      ...d, niveau: d.niveau as SaisieConcours["niveau"], nbPlaces: Number(d.nbPlaces),
      fraisConcours: Number(d.fraisConcours), fraisInscription: Number(d.fraisInscription),
    };
    try {
      await (id ? modifierConcours(id, saisie) : creerConcours(saisie));
      await client.invalidateQueries({ queryKey: ["concours"] });
      naviguer("/admin/concours");
    } catch (err) {
      setErreur(messageErreur(err));
      setEnvoi(false);
    }
  }

  return (
    <>
      <EnTetePage titre={id ? "Modifier le concours" : "Nouveau concours"} sousTitre="Le concours est enregistré en brouillon : publiez-le ensuite depuis la liste." />
      <form onSubmit={soumettre} className="flex flex-col gap-4 max-w-3xl">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        {parcours.length === 0 && <Alerte type="attention">Aucun parcours n'est défini : l'administrateur doit d'abord créer les mentions et parcours.</Alerte>}
        <Carte titre="Identification" icone="concours">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Champ label="Titre" required minLength={3} value={d.titre} onChange={maj("titre")} conteneurClassName="md:col-span-2" placeholder="Concours d'entrée en L1 Informatique 2026" />
            <Select label="Parcours" required options={parcours} placeholder="Choisir un parcours" value={d.parcoursId} onChange={maj("parcoursId")} conteneurClassName="md:col-span-2" />
            <Select label="Niveau d'entrée" required value={d.niveau} onChange={maj("niveau")}
              options={[{ valeur: "L1", libelle: "Licence 1" }, { valeur: "L3", libelle: "Licence 3" }, { valeur: "M1", libelle: "Master 1" }]} />
            <Champ label="Année universitaire" required pattern="\d{4}-\d{4}" value={d.anneeUniversitaire} onChange={maj("anneeUniversitaire")} aide="Format 2026-2027" />
            <Champ label="Nombre de places" type="number" min={1} required value={d.nbPlaces} onChange={maj("nbPlaces")} />
            <ZoneTexte label="Description" rows={3} value={d.description} onChange={maj("description")} conteneurClassName="md:col-span-2" />
          </div>
        </Carte>
        <Carte titre="Calendrier" icone="calendrier">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Champ label="Ouverture des inscriptions" type="date" required value={d.dateOuverture} onChange={maj("dateOuverture")} />
            <Champ label="Clôture des inscriptions" type="date" required value={d.dateCloture} onChange={maj("dateCloture")} min={d.dateOuverture || undefined} />
            <Champ label="Date de l'épreuve" type="date" required value={d.dateEpreuve} onChange={maj("dateEpreuve")} min={d.dateCloture || undefined}
              erreur={datesKo ? "Ouverture < clôture < épreuve" : null} />
          </div>
        </Carte>
        <Carte titre="Frais (Ariary)" icone="paiement">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Champ label="Frais de concours" type="number" min={300} step={1} required value={d.fraisConcours} onChange={maj("fraisConcours")} aide="300 Ar minimum (Papi)" />
            <Champ label="Frais d'inscription (si admis)" type="number" min={300} step={1} required value={d.fraisInscription} onChange={maj("fraisInscription")} aide="300 Ar minimum (Papi)" />
          </div>
        </Carte>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <LienBouton to="/admin/concours" variante="secondaire">Annuler</LienBouton>
          <Bouton type="submit" icone="coche" chargement={envoi}>{id ? "Enregistrer" : "Créer le brouillon"}</Bouton>
        </div>
      </form>
    </>
  );
}
