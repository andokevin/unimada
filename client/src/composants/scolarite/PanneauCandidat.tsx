import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { messageErreur, recupererBlob } from "../../api/client";
import { formaterTaille, LIBELLES_PIECES, PIECES_CANDIDATURE } from "../../api/pieces";
import { deciderDossier, deciderPiece, usePiecesCandidature, type CandidatureGestion } from "../../api/scolarite";
import type { PieceJustificative } from "../../api/types";
import { Alerte } from "../Alerte";
import { BadgeStatut } from "../BadgeStatut";
import { Bouton } from "../Bouton";
import { LigneInfo } from "../Carte";
import { Chargement, ErreurChargement } from "../Chargement";
import { Icone } from "../Icone";
import { Confirmation, Modale } from "../Modale";

type Decision = { type: "refuserPiece"; piece: PieceJustificative } | { type: "rejeter" } | { type: "valider" } | null;

// UC10 étape 2 — contrôle des pièces (F24) puis décision sur le dossier (RG26 : pas de validation si incomplet)
export function PanneauCandidat({ c, modifiable, onFermer }: { c: CandidatureGestion; modifiable: boolean; onFermer: () => void }) {
  const client = useQueryClient();
  const { data, isPending, error, refetch } = usePiecesCandidature(c.id);
  const [apercu, setApercu] = useState<{ piece: PieceJustificative; url: string } | null>(null);
  const [decision, setDecision] = useState<Decision>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);

  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu.url); }, [apercu]);

  const rafraichir = () => Promise.all([
    client.invalidateQueries({ queryKey: ["pieces", "candidature", c.id] }),
    client.invalidateQueries({ queryKey: ["concours"] }),
  ]);

  async function voir(p: PieceJustificative) {
    setErreur(null);
    setEnCours(p.id);
    try {
      const { blob } = await recupererBlob(`/pieces/${p.id}/fichier`);
      setApercu({ piece: p, url: URL.createObjectURL(blob) });
    } catch (e) { setErreur(messageErreur(e)); } finally { setEnCours(null); }
  }

  async function valider(p: PieceJustificative) {
    setErreur(null);
    setEnCours(p.id);
    try { await deciderPiece(p.id, "VALIDEE"); await rafraichir(); } catch (e) { setErreur(messageErreur(e)); } finally { setEnCours(null); }
  }

  const dossierModifiable = modifiable && ["PAYEE", "VALIDEE", "REJETEE"].includes(c.statut);
  const incomplet = !!data && (data.manquantes.length > 0 || data.pieces.some((p) => p.statut === "REFUSEE"));

  return (
    <Modale titre={`Dossier ${c.numeroDossier}`} onFermer={onFermer} large pied={dossierModifiable && (
      <>
        <Bouton variante="danger" icone="erreur" onClick={() => setDecision({ type: "rejeter" })}>Rejeter le dossier</Bouton>
        <Bouton variante="succes" icone="coche" disabled={incomplet} onClick={() => setDecision({ type: "valider" })}
          title={incomplet ? "Dossier incomplet : toutes les pièces doivent être déposées et non refusées" : undefined}>
          Valider le dossier
        </Bouton>
      </>
    )}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-headline-sm">{c.nom} {c.prenom}</p>
            <p className="text-body-sm text-on-surface-variant">{c.email} · {c.telephone ?? "—"}</p>
          </div>
          <BadgeStatut statut={c.statut} />
        </div>
        <div className="bg-surface-low rounded-lg px-3">
          <LigneInfo libelle="Baccalauréat" valeur={`Série ${c.serieBac} · ${c.anneeBac}`} />
          {c.motifRejet && <LigneInfo libelle="Motif du rejet" valeur={c.motifRejet} />}
        </div>
        {c.statut === "EN_ATTENTE_PAIEMENT" && <Alerte type="attention">Frais de concours non payés : le dossier ne peut pas encore être étudié (RG08).</Alerte>}
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}

        <section>
          <h3 className="text-label-lg mb-2">Pièces justificatives</h3>
          {isPending ? <Chargement /> : error ? <ErreurChargement erreur={error} reessayer={refetch} /> : (
            <ul className="flex flex-col gap-2">
              {PIECES_CANDIDATURE.map((t) => {
                const p = data.pieces.find((x) => x.type === t);
                if (!p) return (
                  <li key={t} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-danger bg-danger-fond">
                    <span className="text-label-lg text-danger">{LIBELLES_PIECES[t]}</span>
                    <BadgeStatut statut="MANQUANTE" />
                  </li>
                );
                return (
                  <li key={t} className={`p-3 rounded-lg border ${p.statut === "REFUSEE" ? "border-danger" : "border-bordure"} flex flex-col gap-2`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-label-lg">{LIBELLES_PIECES[t]}</p>
                        <p className="text-body-sm text-on-surface-variant truncate">{p.nomFichier} · {formaterTaille(p.taille)}</p>
                      </div>
                      <BadgeStatut statut={p.statut} />
                    </div>
                    {p.statut === "REFUSEE" && <p className="text-body-sm text-danger">Motif : {p.motifRefus}</p>}
                    <div className="flex flex-wrap gap-1.5">
                      <Bouton taille="sm" variante="secondaire" icone="oeil" chargement={enCours === p.id && !apercu} onClick={() => voir(p)}>Aperçu</Bouton>
                      {modifiable && p.statut !== "VALIDEE" && <Bouton taille="sm" variante="succes" icone="coche" disabled={!!enCours} onClick={() => valider(p)}>Valider</Bouton>}
                      {modifiable && p.statut !== "REFUSEE" && <Bouton taille="sm" variante="danger" icone="fermer" onClick={() => setDecision({ type: "refuserPiece", piece: p })}>Refuser</Bouton>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {apercu && (
          <section className="border border-bordure rounded-lg overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-surface-low">
              <span className="text-label-md truncate">{apercu.piece.nomFichier}</span>
              <div className="flex gap-1">
                <a href={apercu.url} target="_blank" rel="noopener noreferrer" className="text-label-md text-secondary px-2 min-h-[36px] inline-flex items-center">Ouvrir</a>
                <button onClick={() => setApercu(null)} className="w-9 h-9 flex items-center justify-center" aria-label="Fermer l'aperçu"><Icone nom="fermer" taille={18} /></button>
              </div>
            </div>
            {apercu.piece.typeMime === "application/pdf"
              ? <iframe src={apercu.url} title={apercu.piece.nomFichier} className="w-full h-[60vh] bg-surface-container" />
              : <img src={apercu.url} alt={apercu.piece.nomFichier} className="w-full max-h-[60vh] object-contain bg-surface-container" />}
          </section>
        )}
      </div>

      {decision?.type === "refuserPiece" && (
        <Confirmation titre="Refuser la pièce" libelle="Refuser" variante="danger"
          message={<>Le candidat verra le motif et devra déposer un nouveau fichier pour « {LIBELLES_PIECES[decision.piece.type]} ».</>}
          motif={{ label: "Motif du refus" }}
          onConfirmer={async (m) => { await deciderPiece(decision.piece.id, "REFUSEE", m); await rafraichir(); }}
          onFermer={() => setDecision(null)} />
      )}
      {decision?.type === "rejeter" && (
        <Confirmation titre="Rejeter le dossier" libelle="Rejeter" variante="danger"
          message={<>Le dossier {c.numeroDossier} ne sera pas admis à concourir.</>}
          motif={{ label: "Motif du rejet" }}
          onConfirmer={async (m) => { await deciderDossier(c.id, "REJETEE", m); await rafraichir(); onFermer(); }}
          onFermer={() => setDecision(null)} />
      )}
      {decision?.type === "valider" && (
        <Confirmation titre="Valider le dossier" libelle="Valider" variante="succes"
          message={<>Le candidat {c.nom} {c.prenom} est admis à concourir. Sa note pourra être saisie après l'épreuve.</>}
          onConfirmer={async () => { await deciderDossier(c.id, "VALIDEE"); await rafraichir(); onFermer(); }}
          onFermer={() => setDecision(null)} />
      )}
    </Modale>
  );
}
