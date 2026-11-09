import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur } from "../../api/client";
import { saisirNotes, useCandidaturesConcours } from "../../api/scolarite";
import { Alerte } from "../Alerte";
import { BadgeStatut } from "../BadgeStatut";
import { Bouton } from "../Bouton";
import { Carte } from "../Carte";
import { Chargement, ErreurChargement, EtatVide } from "../Chargement";

const EVALUES = ["VALIDEE", "ADMIS", "LISTE_ATTENTE", "NON_ADMIS"];

// UC10 étapes 3-4 — saisie des notes des candidats validés, puis classement automatique (RG09)
export function SaisieNotes({ concoursId, modifiable }: { concoursId: string; modifiable: boolean }) {
  const { data, isPending, error, refetch } = useCandidaturesConcours(concoursId);
  const client = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState<{ type: "succes" | "erreur"; texte: string } | null>(null);

  const evalues = (data ?? []).filter((c) => EVALUES.includes(c.statut));
  useEffect(() => {
    if (data) setNotes(Object.fromEntries(data.filter((c) => EVALUES.includes(c.statut)).map((c) => [c.id, c.note ? String(Number(c.note)) : ""])));
  }, [data]);

  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;
  if (evalues.length === 0) return <Carte><EtatVide icone="concours" titre="Aucun candidat validé">Validez d'abord les dossiers complets dans l'onglet « Dossiers et pièces ».</EtatVide></Carte>;

  const invalide = (v: string) => v !== "" && (Number.isNaN(Number(v.replace(",", "."))) || Number(v.replace(",", ".")) < 0 || Number(v.replace(",", ".")) > 20);
  const erreurs = Object.values(notes).some(invalide);
  const sansNote = evalues.filter((c) => !notes[c.id]).length;

  async function enregistrer() {
    setEnvoi(true);
    setMessage(null);
    try {
      const liste = await saisirNotes(concoursId, evalues.map((c) => {
        const v = notes[c.id]?.replace(",", ".") ?? "";
        return { candidatureId: c.id, note: v === "" ? null : Number(v) };
      }));
      client.setQueryData(["concours", concoursId, "candidatures", ""], liste);
      await client.invalidateQueries({ queryKey: ["concours"] });
      setMessage({ type: "succes", texte: "Notes enregistrées. Le classement a été recalculé (admis dans la limite des places, puis liste d'attente ; non admis sous 10/20)." });
    } catch (e) {
      setMessage({ type: "erreur", texte: messageErreur(e) });
    } finally {
      setEnvoi(false);
    }
  }

  const tries = [...evalues].sort((a, b) => (a.rang ?? 9999) - (b.rang ?? 9999) || a.nom.localeCompare(b.nom));
  return (
    <Carte titre="Notes de l'épreuve (sur 20)" icone="diplome" actions={modifiable && (
      <Bouton icone="coche" onClick={enregistrer} chargement={envoi} disabled={erreurs}>Enregistrer et classer</Bouton>
    )}>
      <div className="flex flex-col gap-3">
        {message && <Alerte type={message.type}>{message.texte}</Alerte>}
        {sansNote > 0 && <Alerte type="attention">{sansNote} candidat(s) sans note : la publication des résultats sera refusée tant qu'ils n'ont pas de note.</Alerte>}
        <table className="w-full text-body-md">
          <thead>
            <tr className="border-b border-bordure text-label-md text-on-surface-variant uppercase">
              <th className="text-left py-2 pr-2">Rang</th>
              <th className="text-left py-2 pr-2">Candidat</th>
              <th className="text-left py-2 pr-2 hidden sm:table-cell">Statut</th>
              <th className="text-right py-2 w-28">Note /20</th>
            </tr>
          </thead>
          <tbody>
            {tries.map((c) => (
              <tr key={c.id} className="border-b border-bordure last:border-0">
                <td className="py-2 pr-2 tnum">{c.rang ?? "—"}</td>
                <td className="py-2 pr-2">
                  <span className="font-semibold block">{c.nom} {c.prenom}</span>
                  <span className="text-body-sm text-on-surface-variant tnum">{c.numeroDossier}</span>
                  <span className="sm:hidden block mt-1"><BadgeStatut statut={c.statut} /></span>
                </td>
                <td className="py-2 pr-2 hidden sm:table-cell"><BadgeStatut statut={c.statut} /></td>
                <td className="py-2 text-right">
                  <input
                    type="text" inputMode="decimal" aria-label={`Note de ${c.nom} ${c.prenom}`}
                    disabled={!modifiable}
                    value={notes[c.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [c.id]: e.target.value }))}
                    className={`w-24 min-h-[44px] px-3 rounded-lg border text-right tnum text-body-lg ${invalide(notes[c.id] ?? "") ? "border-danger bg-danger-fond" : "border-bordure"} focus:outline-none focus:border-secondary disabled:bg-surface-low`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Carte>
  );
}
