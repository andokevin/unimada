import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { depublierPublication, publierPublication, supprimerPublication, usePublications } from "../../api/communication";
import type { Publication } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation, Modale } from "../../composants/Modale";
import { ChampPhoto } from "../../composants/ChampPhoto";
import { envoyerImagePublication, retirerImagePublication } from "../../api/images";
import { FormulairePublication } from "../../composants/communication/FormulairePublication";
import { formaterDate, libelleNiveau, libelleTypePublication } from "../../utils/format";

function libelleAudience(p: Publication) {
  if (p.audience === "PUBLIC") return "Public";
  if (p.audience === "CANDIDATS") return "Candidats d'un concours";
  return `Étudiants${p.niveau ? ` ${libelleNiveau(p.niveau)}` : ""}${p.parcoursId ? " · un parcours" : ""}`;
}

// UC16 — gérer les publications : créer, publier / épingler, dépublier, supprimer
export default function PagePublications() {
  const { data, isPending, error, refetch } = usePublications();
  const client = useQueryClient();
  const [nouvelle, setNouvelle] = useState(false);
  const [aSupprimer, setASupprimer] = useState<Publication | null>(null);
  const [photoDe, setPhotoDe] = useState<Publication | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const rafraichir = () => client.invalidateQueries({ queryKey: ["com", "publications"] });

  async function agir(p: Publication, action: () => Promise<unknown>) {
    setEnCours(p.id);
    setErreur(null);
    try { await action(); await rafraichir(); } catch (e) { setErreur(messageErreur(e)); } finally { setEnCours(null); }
  }

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  return (
    <>
      <EnTetePage titre="Publications" sousTitre="Actualités, événements et annonces de la vitrine et des espaces"
        actions={<Bouton icone="plus" onClick={() => setNouvelle(true)}>Nouvelle publication</Bouton>} />
      {erreur && <Alerte type="erreur" className="mb-4">{erreur}</Alerte>}
      {data.length === 0 ? <Carte><EtatVide icone="annonce" titre="Aucune publication">Créez la première actualité de votre université.</EtatVide></Carte> : (
        <div className="flex flex-col gap-3">
          {data.map((p) => {
            const auto = p.type === "RESULTAT_CONCOURS";
            const charge = enCours === p.id;
            return (
              <Carte key={p.id}>
                <div className="flex flex-col gap-2">
                  {p.imageUrl && <img src={p.imageUrl} alt={p.titre} loading="lazy" width={600} height={300} className="w-full max-w-sm aspect-[2/1] object-cover rounded-lg border border-bordure" />}
                  <div className="flex flex-wrap items-center gap-2">
                    <BadgeStatut statut={p.statut} />
                    {p.epinglee && <span className="inline-flex items-center gap-1 text-label-md text-alerte"><Icone nom="epingle" taille={14} />Épinglée</span>}
                    <span className="text-label-md text-secondary">{libelleTypePublication(p.type)}</span>
                    <span className="text-label-md text-on-surface-variant">· {libelleAudience(p)}</span>
                    <span className="text-label-md text-on-surface-variant">· {formaterDate(p.publieeLe ?? p.creeLe)}</span>
                  </div>
                  <h2 className="text-headline-sm">{p.titre}</h2>
                  <p className="text-body-md text-on-surface-variant line-clamp-2 whitespace-pre-line">{p.contenu}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {p.statut === "BROUILLON" ? (
                      <>
                        <Bouton taille="sm" icone="annonce" chargement={charge} onClick={() => agir(p, () => publierPublication(p.id, false))}>Publier</Bouton>
                        <Bouton taille="sm" variante="secondaire" icone="epingle" disabled={charge} onClick={() => agir(p, () => publierPublication(p.id, true))}>Publier et épingler</Bouton>
                      </>
                    ) : (
                      <>
                        <Bouton taille="sm" variante="secondaire" icone="epingle" chargement={charge} onClick={() => agir(p, () => publierPublication(p.id, !p.epinglee))}>
                          {p.epinglee ? "Désépingler" : "Épingler"}
                        </Bouton>
                        <Bouton taille="sm" variante="secondaire" disabled={charge} onClick={() => agir(p, () => depublierPublication(p.id))}>Dépublier</Bouton>
                      </>
                    )}
                    {!auto && <Bouton taille="sm" variante="secondaire" icone="televerser" disabled={charge} onClick={() => setPhotoDe(p)}>Photo</Bouton>}
                    {!auto && <Bouton taille="sm" variante="danger" disabled={charge} onClick={() => setASupprimer(p)}>Supprimer</Bouton>}
                  </div>
                  {auto && <p className="text-body-sm text-on-surface-variant">Page de résultats générée automatiquement à la publication des résultats du concours.</p>}
                </div>
              </Carte>
            );
          })}
        </div>
      )}
      {nouvelle && <FormulairePublication onFermer={() => setNouvelle(false)} onCree={rafraichir} />}
      {photoDe && (
        <Modale titre={`Photo — ${photoDe.titre}`} onFermer={() => setPhotoDe(null)} pied={<Bouton onClick={() => setPhotoDe(null)}>Terminé</Bouton>}>
          <ChampPhoto
            imageActuelle={photoDe.imageUrl}
            envoyer={async (f, onProgress) => {
              const r = await envoyerImagePublication(photoDe.id, f, onProgress);
              setPhotoDe({ ...photoDe, imageUrl: r.imageUrl });
              await rafraichir();
            }}
            retirer={async () => {
              await retirerImagePublication(photoDe.id);
              setPhotoDe({ ...photoDe, imageUrl: null });
              await rafraichir();
            }}
          />
        </Modale>
      )}
      {aSupprimer && (
        <Confirmation titre="Supprimer la publication" libelle="Supprimer" variante="danger"
          message={<>« {aSupprimer.titre} » sera définitivement supprimée.</>}
          onConfirmer={async () => { await supprimerPublication(aSupprimer.id); await rafraichir(); }}
          onFermer={() => setASupprimer(null)} />
      )}
    </>
  );
}
