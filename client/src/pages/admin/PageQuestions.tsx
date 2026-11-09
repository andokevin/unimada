import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { archiverQuestion, questionVersFaq, repondreQuestion, useQuestions, type QuestionVisiteur } from "../../api/communication";
import { Alerte } from "../../composants/Alerte";
import { BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { ZoneTexte } from "../../composants/Champ";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { formaterDateHeure } from "../../utils/format";

const FILTRES = [["NOUVELLE", "Nouvelles"], ["REPONDUE", "Répondues"], ["ARCHIVEE", "Archivées"], ["", "Toutes"]] as const;

// UC20 — répondre aux questions des visiteurs (réponse envoyée par email) ; extension UC18 « Ajouter à la FAQ »
export default function PageQuestions() {
  const [statut, setStatut] = useState<string>("NOUVELLE");
  const { data, isPending, error, refetch } = useQuestions(statut || undefined);

  return (
    <>
      <EnTetePage titre="Questions des visiteurs" sousTitre="Questions posées depuis la vitrine ; la réponse est envoyée par email" />
      <div className="flex flex-wrap gap-1 bg-surface-container rounded-lg p-1 mb-4 w-fit" role="tablist">
        {FILTRES.map(([v, l]) => (
          <button key={v} role="tab" aria-selected={statut === v} onClick={() => setStatut(v)}
            className={`px-4 min-h-[40px] rounded-md text-label-lg ${statut === v ? "bg-surface-lowest text-secondary shadow-carte" : "text-on-surface-variant"}`}>{l}</button>
        ))}
      </div>
      {isPending ? <Chargement /> : error ? <ErreurChargement erreur={error} reessayer={refetch} /> : data.length === 0 ? (
        <Carte><EtatVide icone="question" titre={statut === "NOUVELLE" ? "Aucune nouvelle question" : "Aucune question"}>Tout est à jour.</EtatVide></Carte>
      ) : (
        <div className="flex flex-col gap-3">{data.map((q) => <CarteQuestion key={q.id} q={q} />)}</div>
      )}
    </>
  );
}

function CarteQuestion({ q }: { q: QuestionVisiteur }) {
  const client = useQueryClient();
  const [reponse, setReponse] = useState("");
  const [enCours, setEnCours] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "succes" | "erreur"; texte: string } | null>(null);

  async function agir(nom: string, action: () => Promise<unknown>, succes: string) {
    setEnCours(nom);
    setMessage(null);
    try {
      await action();
      setMessage({ type: "succes", texte: succes });
      await client.invalidateQueries({ queryKey: ["com"] });
    } catch (e) {
      setMessage({ type: "erreur", texte: messageErreur(e) });
    } finally {
      setEnCours(null);
    }
  }

  return (
    <Carte>
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-label-lg">{q.sujet}</p>
            <p className="text-body-sm text-on-surface-variant break-all">{q.nom} · <a href={`mailto:${q.email}`} className="text-secondary">{q.email}</a> · {formaterDateHeure(q.poseeLe)}</p>
          </div>
          <BadgeStatut statut={q.statut} />
        </div>
        <p className="text-body-md whitespace-pre-line bg-surface-low rounded-lg p-3">{q.message}</p>
        {message && <Alerte type={message.type}>{message.texte}</Alerte>}

        {q.statut === "NOUVELLE" && (
          <>
            <ZoneTexte label="Votre réponse" rows={4} value={reponse} onChange={(e) => setReponse(e.target.value)} aide="Envoyée une seule fois par email au visiteur ; elle ne pourra plus être modifiée." />
            <div className="flex flex-wrap gap-2">
              <Bouton icone="email" disabled={reponse.trim().length < 2 || !!enCours} chargement={enCours === "repondre"}
                onClick={() => agir("repondre", () => repondreQuestion(q.id, reponse.trim()), "Réponse envoyée par email.")}>Envoyer la réponse</Bouton>
              <Bouton variante="secondaire" disabled={!!enCours} chargement={enCours === "archiver"}
                onClick={() => agir("archiver", () => archiverQuestion(q.id), "Question archivée.")}>Archiver</Bouton>
            </div>
          </>
        )}
        {q.reponse && (
          <div className="border-l-4 border-succes pl-3">
            <p className="text-label-md text-succes">Réponse envoyée le {formaterDateHeure(q.reponduLe)}</p>
            <p className="text-body-md whitespace-pre-line">{q.reponse}</p>
          </div>
        )}
        {q.statut === "REPONDUE" && (
          <div>
            <Bouton variante="secondaire" taille="sm" icone="aide" chargement={enCours === "faq"} disabled={!!enCours}
              onClick={() => agir("faq", () => questionVersFaq(q.id), "Ajoutée à la FAQ (en fin de liste) : vous pouvez la retoucher dans « FAQ ».")}>
              Ajouter à la FAQ
            </Bouton>
          </div>
        )}
      </div>
    </Carte>
  );
}
