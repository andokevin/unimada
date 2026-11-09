import { useRef, useState } from "react";
import { messageErreur } from "../../api/client";
import { creerParcours, modifierParcours } from "../../api/administration";
import { envoyerImageParcours, retirerImageParcours } from "../../api/images";
import type { ParcoursStructure } from "../../api/scolarite";
import { Alerte } from "../Alerte";
import { Bouton } from "../Bouton";
import { Champ, ZoneTexte } from "../Champ";
import { ChampPhoto } from "../ChampPhoto";
import { Modale } from "../Modale";

interface Props {
  mentionId: string;
  nomMention: string;
  parcours?: ParcoursStructure;
  onFermer: () => void;
  onEnregistre: () => Promise<unknown>;
}

// UC03 — créer ou modifier un parcours : présentation, débouchés, conditions d'admission et photo (vitrine)
export function FormulaireParcours({ mentionId, nomMention, parcours, onFermer, onEnregistre }: Props) {
  const [d, setD] = useState({
    code: parcours?.code ?? "", nom: parcours?.nom ?? "", description: parcours?.description ?? "",
    debouches: parcours?.debouches ?? "", conditionsAdmission: parcours?.conditionsAdmission ?? "",
  });
  const [image, setImage] = useState(parcours?.imageUrl ?? null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [progression, setProgression] = useState<number | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const cree = useRef<string | null>(null);
  const maj = (k: keyof typeof d) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [k]: e.target.value }));

  async function enregistrer() {
    if (d.nom.trim().length < 2 || (!parcours && !d.code.trim())) return setErreur("Le code et le nom (2 caractères minimum) sont obligatoires.");
    setErreur(null);
    setEnvoi(true);
    const infos = { nom: d.nom.trim(), description: d.description.trim(), debouches: d.debouches.trim(), conditionsAdmission: d.conditionsAdmission.trim() };
    try {
      if (parcours) {
        await modifierParcours(parcours.id, infos);
      } else {
        // Si la photo a échoué au premier essai, le parcours existe déjà : on ne le recrée pas.
        const id = cree.current ?? (await creerParcours({ ...infos, mentionId, code: d.code.trim() })).id;
        cree.current = id;
        if (photo) {
          setProgression(0);
          await envoyerImageParcours(id, photo, setProgression);
        }
      }
      await onEnregistre();
      onFermer();
    } catch (e) {
      setErreur(messageErreur(e) + (cree.current ? " Le parcours est créé : réessayez pour la photo." : ""));
      if (cree.current) await onEnregistre();
      setEnvoi(false);
      setProgression(null);
    }
  }

  return (
    <Modale titre={parcours ? `Modifier « ${parcours.nom} »` : `Nouveau parcours — ${nomMention}`} onFermer={onFermer} large pied={<>
      <Bouton variante="secondaire" onClick={onFermer}>Annuler</Bouton>
      <Bouton icone="coche" chargement={envoi} onClick={enregistrer}>Enregistrer</Bouton>
    </>}>
      <div className="flex flex-col gap-3">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <div className="grid grid-cols-1 sm:grid-cols-[8rem_1fr] gap-3">
          <Champ label="Code" required maxLength={20} value={d.code} onChange={maj("code")} disabled={!!parcours} placeholder="IG" className="uppercase" />
          <Champ label="Nom du parcours" required value={d.nom} onChange={maj("nom")} placeholder="Informatique Générale" />
        </div>
        {parcours ? (
          <ChampPhoto
            label="Photo du parcours (vitrine)"
            imageActuelle={image}
            envoyer={async (f, onProgress) => { const r = await envoyerImageParcours(parcours.id, f, onProgress); setImage(r.imageUrl); await onEnregistre(); }}
            retirer={async () => { await retirerImageParcours(parcours.id); setImage(null); await onEnregistre(); }}
          />
        ) : (
          <ChampPhoto label="Photo du parcours (vitrine)" onFichier={setPhoto} progression={progression} />
        )}
        <ZoneTexte label="Présentation" rows={3} value={d.description} onChange={maj("description")} />
        <ZoneTexte label="Débouchés" rows={3} value={d.debouches} onChange={maj("debouches")} placeholder="Développeur, administrateur réseau…" />
        <ZoneTexte label="Conditions d'admission" rows={3} value={d.conditionsAdmission} onChange={maj("conditionsAdmission")} placeholder="Baccalauréat séries C, D ou S ; concours d'entrée…" />
      </div>
    </Modale>
  );
}
