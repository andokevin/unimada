import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { creerMention, modifierMention, supprimerParcours } from "../../api/administration";
import { useStructure, type MentionStructure, type ParcoursStructure } from "../../api/scolarite";
import { Alerte } from "../../composants/Alerte";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Champ, ZoneTexte } from "../../composants/Champ";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation, Modale } from "../../composants/Modale";
import { FormulaireParcours } from "../../composants/administration/FormulaireParcours";

type EditionParcours = { mention: MentionStructure; parcours?: ParcoursStructure } | null;

// UC03 — mentions (filières) et parcours : description, débouchés, conditions d'admission, photo
export default function PageFormations() {
  const { data, isPending, error, refetch } = useStructure();
  const client = useQueryClient();
  const [mention, setMention] = useState<MentionStructure | "nouvelle" | null>(null);
  const [parcours, setParcours] = useState<EditionParcours>(null);
  const [aSupprimer, setASupprimer] = useState<ParcoursStructure | null>(null);
  const rafraichir = () => Promise.all([
    client.invalidateQueries({ queryKey: ["admin", "structure"] }),
    client.invalidateQueries({ queryKey: ["vitrine"] }),
  ]);

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  return (
    <>
      <EnTetePage titre="Mentions et parcours" sousTitre="Formations présentées sur la vitrine et proposées aux concours"
        actions={<Bouton icone="plus" onClick={() => setMention("nouvelle")}>Nouvelle mention</Bouton>} />
      {data.mentions.length === 0 ? <Carte><EtatVide icone="diplome" titre="Aucune mention">Créez la première mention (filière) de l'université.</EtatVide></Carte> : (
        <div className="flex flex-col gap-4">
          {data.mentions.map((m) => (
            <Carte key={m.id} titre={`${m.nom} (${m.code})`} icone="diplome" actions={<>
              <Bouton taille="sm" variante="secondaire" onClick={() => setMention(m)}>Modifier</Bouton>
              <Bouton taille="sm" icone="plus" onClick={() => setParcours({ mention: m })}>Parcours</Bouton>
            </>}>
              {m.description && <p className="text-body-md text-on-surface-variant whitespace-pre-line mb-3">{m.description}</p>}
              {m.parcours.length === 0 ? <p className="text-body-sm text-on-surface-variant">Aucun parcours dans cette mention.</p> : (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {m.parcours.map((p) => (
                    <li key={p.id} className="border border-bordure rounded-lg overflow-hidden flex flex-col">
                      {p.imageUrl
                        ? <img src={p.imageUrl} alt={p.nom} loading="lazy" width={600} height={300} className="w-full aspect-[2/1] object-cover" />
                        : <div className="w-full aspect-[4/1] bg-surface-low flex items-center justify-center text-body-sm text-on-surface-variant">Pas de photo</div>}
                      <div className="p-3 flex flex-col gap-1 flex-1">
                        <p className="text-label-lg">{p.nom} <span className="text-on-surface-variant font-normal">· {p.code}</span></p>
                        <p className="text-body-sm text-on-surface-variant line-clamp-2">{p.description || "Pas encore de présentation."}</p>
                        <div className="flex gap-2 mt-auto pt-2">
                          <Bouton taille="sm" variante="secondaire" onClick={() => setParcours({ mention: m, parcours: p })}>Modifier</Bouton>
                          <Bouton taille="sm" variante="danger" onClick={() => setASupprimer(p)}>Supprimer</Bouton>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Carte>
          ))}
        </div>
      )}

      {mention && <EditionMention mention={mention === "nouvelle" ? null : mention} onFermer={() => setMention(null)} onEnregistre={rafraichir} />}
      {parcours && (
        <FormulaireParcours mentionId={parcours.mention.id} nomMention={parcours.mention.nom} parcours={parcours.parcours}
          onFermer={() => setParcours(null)} onEnregistre={rafraichir} />
      )}
      {aSupprimer && (
        <Confirmation titre="Supprimer le parcours" libelle="Supprimer" variante="danger"
          message={<>« {aSupprimer.nom} » sera supprimé, ainsi que sa photo. Impossible si un concours l'utilise.</>}
          onConfirmer={async () => { await supprimerParcours(aSupprimer.id); await rafraichir(); }}
          onFermer={() => setASupprimer(null)} />
      )}
    </>
  );
}

function EditionMention({ mention, onFermer, onEnregistre }: { mention: MentionStructure | null; onFermer: () => void; onEnregistre: () => Promise<unknown> }) {
  const [d, setD] = useState({ code: mention?.code ?? "", nom: mention?.nom ?? "", description: mention?.description ?? "" });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function enregistrer() {
    if (d.nom.trim().length < 2 || !d.code.trim()) return setErreur("Le code et le nom sont obligatoires.");
    setEnvoi(true);
    setErreur(null);
    try {
      await (mention
        ? modifierMention(mention.id, { nom: d.nom.trim(), description: d.description.trim() })
        : creerMention({ code: d.code.trim(), nom: d.nom.trim(), description: d.description.trim() }));
      await onEnregistre();
      onFermer();
    } catch (e) { setErreur(messageErreur(e)); setEnvoi(false); }
  }

  return (
    <Modale titre={mention ? "Modifier la mention" : "Nouvelle mention"} onFermer={onFermer} pied={<>
      <Bouton variante="secondaire" onClick={onFermer}>Annuler</Bouton>
      <Bouton icone="coche" chargement={envoi} onClick={enregistrer}>Enregistrer</Bouton>
    </>}>
      <div className="flex flex-col gap-3">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <Champ label="Code" required maxLength={20} disabled={!!mention} value={d.code} onChange={(e) => setD({ ...d, code: e.target.value })} placeholder="INFO" className="uppercase" />
        <Champ label="Nom de la mention" required value={d.nom} onChange={(e) => setD({ ...d, nom: e.target.value })} placeholder="Informatique" />
        <ZoneTexte label="Description" rows={4} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
      </div>
    </Modale>
  );
}
