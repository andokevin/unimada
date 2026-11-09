import { useRef, useState, type FormEvent } from "react";
import { messageErreur } from "../../api/client";
import { creerPublication, publierPublication, useConcoursCiblables, type SaisiePublication } from "../../api/communication";
import { envoyerImagePublication } from "../../api/images";
import { useStructure } from "../../api/scolarite";
import { ChampPhoto } from "../ChampPhoto";
import type { Audience, Niveau } from "../../api/types";
import { libelleNiveau } from "../../utils/format";
import { Alerte } from "../Alerte";
import { Bouton } from "../Bouton";
import { Champ, ZoneTexte } from "../Champ";
import { Modale } from "../Modale";
import { Select } from "../Select";

const TYPES = [{ valeur: "ACTUALITE", libelle: "Actualité" }, { valeur: "EVENEMENT", libelle: "Événement" }, { valeur: "ANNONCE", libelle: "Annonce" }];
const AUDIENCES = [
  { valeur: "PUBLIC", libelle: "Public (vitrine)" },
  { valeur: "ETUDIANTS", libelle: "Étudiants (espace)" },
  { valeur: "CANDIDATS", libelle: "Candidats d'un concours (espace)" },
];
export const NIVEAUX = ["L1", "L2", "L3", "M1", "M2"].map((n) => ({ valeur: n, libelle: libelleNiveau(n) }));

/** Options « parcours » de l'université (mention — parcours). */
export function useOptionsParcours() {
  const { data } = useStructure();
  return (data?.mentions ?? []).flatMap((m) => m.parcours.map((p) => ({ valeur: p.id, libelle: `${m.nom} — ${p.nom}` })));
}

// UC16 — nouvelle publication : audience et cible dynamique, brouillon ou publication immédiate
export function FormulairePublication({ onFermer, onCree }: { onFermer: () => void; onCree: () => void }) {
  const [d, setD] = useState({ titre: "", contenu: "", imageUrl: "", type: "ACTUALITE", audience: "PUBLIC", parcoursId: "", niveau: "", concoursId: "" });
  const [epinglee, setEpinglee] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const creee = useRef<string | null>(null);
  const [progression, setProgression] = useState<number | null>(null);
  const [envoi, setEnvoi] = useState<"brouillon" | "publier" | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const parcours = useOptionsParcours();
  const concours = useConcoursCiblables();
  const maj = (k: keyof typeof d) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [k]: e.target.value }));

  async function enregistrer(e: FormEvent, publier: boolean) {
    e.preventDefault();
    if (d.audience === "CANDIDATS" && !d.concoursId) return setErreur("Choisissez le concours ciblé.");
    setErreur(null);
    setEnvoi(publier ? "publier" : "brouillon");
    const saisie: SaisiePublication = {
      titre: d.titre.trim(), contenu: d.contenu.trim(), imageUrl: d.imageUrl.trim() || undefined,
      type: d.type as SaisiePublication["type"], audience: d.audience as Audience,
      parcoursId: d.audience === "ETUDIANTS" ? d.parcoursId || undefined : undefined,
      niveau: d.audience === "ETUDIANTS" ? (d.niveau as Niveau) || undefined : undefined,
      concoursId: d.audience === "CANDIDATS" ? d.concoursId : undefined,
    };
    try {
      // Si la photo a échoué au premier essai, la publication existe déjà : on ne la recrée pas.
      const id = creee.current ?? (await creerPublication(saisie)).id;
      creee.current = id;
      if (photo) {
        setProgression(0);
        await envoyerImagePublication(id, photo, setProgression);
      }
      if (publier) await publierPublication(id, epinglee);
      onCree();
      onFermer();
    } catch (err) {
      setErreur(messageErreur(err) + (creee.current ? " La publication est enregistrée en brouillon : réessayez pour la photo." : ""));
      if (creee.current) onCree();
      setEnvoi(null);
      setProgression(null);
    }
  }

  return (
    <Modale titre="Nouvelle publication" onFermer={onFermer} large pied={<>
      <Bouton variante="secondaire" onClick={onFermer}>Annuler</Bouton>
      <Bouton variante="secondaire" chargement={envoi === "brouillon"} disabled={!!envoi} onClick={(e) => enregistrer(e, false)}>Enregistrer en brouillon</Bouton>
      <Bouton icone="annonce" chargement={envoi === "publier"} disabled={!!envoi} onClick={(e) => enregistrer(e, true)}>Publier</Bouton>
    </>}>
      <form className="flex flex-col gap-3" onSubmit={(e) => enregistrer(e, true)}>
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <Champ label="Titre" required minLength={3} maxLength={200} value={d.titre} onChange={maj("titre")} />
        <ZoneTexte label="Contenu" required rows={6} value={d.contenu} onChange={maj("contenu")} aide="Les retours à la ligne sont conservés." />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select label="Type" options={TYPES} value={d.type} onChange={maj("type")} />
          <Select label="Audience" options={AUDIENCES} value={d.audience} onChange={maj("audience")} />
        </div>
        {d.audience === "ETUDIANTS" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-low rounded-lg p-3">
            <Select label="Parcours" placeholder="Tous les parcours" options={parcours} value={d.parcoursId} onChange={maj("parcoursId")} />
            <Select label="Niveau" placeholder="Tous les niveaux" options={NIVEAUX} value={d.niveau} onChange={maj("niveau")} />
          </div>
        )}
        {d.audience === "CANDIDATS" && (
          <div className="bg-surface-low rounded-lg p-3">
            <Select label="Concours" required placeholder="Choisir un concours" options={concours.options} value={d.concoursId} onChange={maj("concoursId")}
              aide={concours.partiel ? "Seuls les concours ouverts sont proposés pour votre rôle." : undefined} />
          </div>
        )}
        <ChampPhoto label="Photo (facultatif)" onFichier={setPhoto} progression={progression} />
        {!photo && (
          <details className="text-body-sm">
            <summary className="cursor-pointer text-secondary min-h-[44px] inline-flex items-center">Ou utiliser l'adresse d'une image externe</summary>
            <Champ label="Adresse de l'image" type="url" value={d.imageUrl} onChange={maj("imageUrl")} placeholder="https://…" aide="Préférez une image légère : la vitrine est consultée en 3G." />
          </details>
        )}
        <label className="flex items-center gap-3 min-h-[44px]">
          <input type="checkbox" checked={epinglee} onChange={(e) => setEpinglee(e.target.checked)} className="w-5 h-5 accent-secondary" />
          <span className="text-body-md">Épingler en tête (si publiée maintenant)</span>
        </label>
      </form>
    </Modale>
  );
}
