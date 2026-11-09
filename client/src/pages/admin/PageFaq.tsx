import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { creerFaq, modifierFaq, supprimerFaq, useFaq } from "../../api/communication";
import type { EntreeFaq } from "../../api/types";
import { Alerte } from "../../composants/Alerte";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Champ, ZoneTexte } from "../../composants/Champ";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation, Modale } from "../../composants/Modale";

// UC18 — gérer la FAQ : ajouter, modifier, publier / masquer, réordonner, supprimer
export default function PageFaq() {
  const { data, isPending, error, refetch } = useFaq();
  const client = useQueryClient();
  const [edition, setEdition] = useState<EntreeFaq | "nouvelle" | null>(null);
  const [aSupprimer, setASupprimer] = useState<EntreeFaq | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const rafraichir = () => client.invalidateQueries({ queryKey: ["com", "faq"] });

  async function agir(action: () => Promise<unknown>) {
    setEnCours(true);
    setErreur(null);
    try { await action(); await rafraichir(); } catch (e) { setErreur(messageErreur(e)); } finally { setEnCours(false); }
  }

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  // Réordonner : on renumérote toute la liste (10, 20, 30…) pour éviter les ordres égaux.
  const deplacer = (index: number, sens: -1 | 1) => agir(async () => {
    const liste = [...data];
    const [e] = liste.splice(index, 1);
    liste.splice(index + sens, 0, e);
    await Promise.all(liste.map((x, i) => (x.ordre !== (i + 1) * 10 ? modifierFaq(x.id, { ordre: (i + 1) * 10 }) : null)));
  });

  return (
    <>
      <EnTetePage titre="FAQ" sousTitre="Questions fréquentes affichées sur la vitrine, dans l'ordre choisi"
        actions={<Bouton icone="plus" onClick={() => setEdition("nouvelle")}>Nouvelle question</Bouton>} />
      {erreur && <Alerte type="erreur" className="mb-4">{erreur}</Alerte>}
      {data.length === 0 ? <Carte><EtatVide icone="aide" titre="La FAQ est vide" /></Carte> : (
        <ol className="flex flex-col gap-2">
          {data.map((f, i) => (
            <li key={f.id} className="bg-surface-lowest border border-bordure rounded-lg shadow-carte p-4 flex gap-3">
              <div className="flex flex-col gap-1">
                <button aria-label="Monter" disabled={i === 0 || enCours} onClick={() => deplacer(i, -1)} className="w-9 h-9 rounded-lg border border-bordure flex items-center justify-center disabled:opacity-30">
                  <Icone nom="chevronBas" taille={16} className="rotate-180" />
                </button>
                <button aria-label="Descendre" disabled={i === data.length - 1 || enCours} onClick={() => deplacer(i, 1)} className="w-9 h-9 rounded-lg border border-bordure flex items-center justify-center disabled:opacity-30">
                  <Icone nom="chevronBas" taille={16} />
                </button>
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-label-lg">{f.question}</p>
                  <BadgeStatut statut={f.publiee ? "PUBLIEE" : "BROUILLON"} libelle={f.publiee ? "Publiée" : "Masquée"} />
                </div>
                <p className="text-body-md text-on-surface-variant whitespace-pre-line line-clamp-3">{f.reponse}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Bouton taille="sm" variante="secondaire" onClick={() => setEdition(f)}>Modifier</Bouton>
                  <Bouton taille="sm" variante="secondaire" disabled={enCours} onClick={() => agir(() => modifierFaq(f.id, { publiee: !f.publiee }))}>{f.publiee ? "Masquer" : "Publier"}</Bouton>
                  <Bouton taille="sm" variante="danger" onClick={() => setASupprimer(f)}>Supprimer</Bouton>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {edition && (
        <EditionFaq entree={edition === "nouvelle" ? null : edition} ordreSuivant={(data[data.length - 1]?.ordre ?? 0) + 10}
          onFermer={() => setEdition(null)} onEnregistre={rafraichir} />
      )}
      {aSupprimer && (
        <Confirmation titre="Supprimer la question" libelle="Supprimer" variante="danger" message={<>« {aSupprimer.question} » sera supprimée de la FAQ.</>}
          onConfirmer={async () => { await supprimerFaq(aSupprimer.id); await rafraichir(); }} onFermer={() => setASupprimer(null)} />
      )}
    </>
  );
}

function EditionFaq({ entree, ordreSuivant, onFermer, onEnregistre }: { entree: EntreeFaq | null; ordreSuivant: number; onFermer: () => void; onEnregistre: () => void }) {
  const [question, setQuestion] = useState(entree?.question ?? "");
  const [reponse, setReponse] = useState(entree?.reponse ?? "");
  const [publiee, setPubliee] = useState(entree?.publiee ?? true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function enregistrer() {
    if (question.trim().length < 5 || reponse.trim().length < 2) return setErreur("La question (5 caractères minimum) et la réponse sont obligatoires.");
    setEnvoi(true);
    setErreur(null);
    try {
      const d = { question: question.trim(), reponse: reponse.trim(), publiee };
      await (entree ? modifierFaq(entree.id, d) : creerFaq({ ...d, ordre: ordreSuivant }));
      onEnregistre();
      onFermer();
    } catch (e) { setErreur(messageErreur(e)); setEnvoi(false); }
  }

  return (
    <Modale titre={entree ? "Modifier la question" : "Nouvelle question"} onFermer={onFermer} pied={<>
      <Bouton variante="secondaire" onClick={onFermer}>Annuler</Bouton>
      <Bouton icone="coche" chargement={envoi} onClick={enregistrer}>Enregistrer</Bouton>
    </>}>
      <div className="flex flex-col gap-3">
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <Champ label="Question" required maxLength={255} value={question} onChange={(e) => setQuestion(e.target.value)} />
        <ZoneTexte label="Réponse" required rows={5} value={reponse} onChange={(e) => setReponse(e.target.value)} />
        <label className="flex items-center gap-3 min-h-[44px]">
          <input type="checkbox" checked={publiee} onChange={(e) => setPubliee(e.target.checked)} className="w-5 h-5 accent-secondary" />
          <span>Publiée sur la vitrine</span>
        </label>
      </div>
    </Modale>
  );
}
