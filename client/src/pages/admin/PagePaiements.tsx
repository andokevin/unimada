import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { marquerRembourse, usePaiements, type LignePaiement } from "../../api/scolarite";
import { BadgeOperateur, BadgeStatut } from "../../composants/BadgeStatut";
import { Bouton } from "../../composants/Bouton";
import { Carte } from "../../composants/Carte";
import { Champ } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { EnTetePage } from "../../composants/MiseEnPageBackOffice";
import { Confirmation } from "../../composants/Modale";
import { Select } from "../../composants/Select";
import { Tableau } from "../../composants/Tableau";
import { formaterAr, formaterDateHeure } from "../../utils/format";

const STATUTS = [["REUSSI", "Réussi"], ["EN_ATTENTE", "En attente"], ["ECHOUE", "Échoué"], ["ANOMALIE", "Anomalie"], ["REMBOURSE", "Remboursé"]]
  .map(([valeur, libelle]) => ({ valeur, libelle }));
const OBJETS = [{ valeur: "FRAIS_CONCOURS", libelle: "Frais de concours" }, { valeur: "FRAIS_INSCRIPTION", libelle: "Frais d'inscription" }];

// UC14 — suivi des encaissements : filtres, total encaissé, anomalies en rouge, « marquer remboursé »
export default function PagePaiements() {
  const [f, setF] = useState({ statut: "", objet: "", du: "", au: "" });
  const filtres = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v || undefined]));
  const { data, isPending, error, refetch, isFetching } = usePaiements(filtres);
  const client = useQueryClient();
  const [aRembourser, setARembourser] = useState<LignePaiement | null>(null);
  const maj = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const anomalies = data?.lignes.filter((l) => l.statut === "ANOMALIE").length ?? 0;

  return (
    <>
      <EnTetePage titre="Paiements" sousTitre="Encaissements Mobile Money confirmés par Papi" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div className="bg-primary-container text-white rounded-lg p-4">
          <p className="text-label-md text-white/80">Total encaissé (filtres en cours)</p>
          <p className="text-headline-lg tnum">{data ? formaterAr(data.totalEncaisse) : "…"}</p>
        </div>
        <div className={`rounded-lg p-4 border ${anomalies ? "bg-danger-fond border-danger-bord text-danger" : "bg-surface-lowest border-bordure text-on-surface-variant"}`}>
          <p className="text-label-md">Paiements en anomalie</p>
          <p className="text-headline-lg tnum">{anomalies}</p>
        </div>
      </div>
      <Carte sansPadding>
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 border-b border-bordure">
          <Select label="Statut" placeholder="Tous" options={STATUTS} value={f.statut} onChange={maj("statut")} />
          <Select label="Objet" placeholder="Tous" options={OBJETS} value={f.objet} onChange={maj("objet")} />
          <Champ label="Du" type="date" value={f.du} onChange={maj("du")} />
          <Champ label="Au" type="date" value={f.au} onChange={maj("au")} min={f.du || undefined} />
        </div>
        {isPending ? <Chargement /> : error ? <div className="p-4"><ErreurChargement erreur={error} reessayer={refetch} /></div> : (
          <>
            <p className="px-4 pt-3 text-body-sm text-on-surface-variant">{data.lignes.length} paiement(s){isFetching ? " · mise à jour…" : ""}</p>
            <Tableau
              lignes={data.lignes}
              cleLigne={(l) => l.id}
              vide="Aucun paiement pour ces filtres"
              classeLigne={(l) => (l.statut === "ANOMALIE" ? "bg-danger-fond" : "")}
              colonnes={[
                { cle: "date", titre: "Date", rendu: (l) => <span className="text-body-sm tnum">{formaterDateHeure(l.creeLe)}</span> },
                { cle: "payeur", titre: "Payeur", rendu: (l) => <span><span className="font-semibold">{l.nom} {l.prenom}</span><span className="block text-body-sm text-on-surface-variant">{l.email}</span></span> },
                { cle: "objet", titre: "Objet", masquerMobile: true, rendu: (l) => (l.objet === "FRAIS_CONCOURS" ? "Concours" : "Inscription") },
                { cle: "montant", titre: "Montant", alignement: "droite", rendu: (l) => (
                  <span className="tnum font-semibold">
                    {formaterAr(l.montant)}
                    {l.statut === "ANOMALIE" && l.montantRecu !== null && <span className="block text-body-sm text-danger">reçu : {formaterAr(l.montantRecu)}</span>}
                  </span>
                ) },
                { cle: "operateur", titre: "Opérateur", masquerMobile: true, rendu: (l) => (l.methode ? <BadgeOperateur methode={l.methode} /> : "—") },
                { cle: "statut", titre: "Statut", rendu: (l) => (
                  <span className="flex flex-col items-end md:items-start gap-1">
                    <BadgeStatut statut={l.statut} />
                    {l.erreur && l.statut !== "REUSSI" && <span className="text-body-sm text-danger">{l.erreur}</span>}
                  </span>
                ) },
                { cle: "ref", titre: "Réf. Papi", masquerMobile: true, rendu: (l) => <span className="text-body-sm tnum break-all">{l.referenceExterne ?? "—"}</span> },
                { cle: "action", titre: "", alignement: "droite", rendu: (l) => l.statut === "ANOMALIE"
                  ? <Bouton taille="sm" variante="danger" onClick={() => setARembourser(l)}>Marquer remboursé</Bouton> : null },
              ]}
            />
          </>
        )}
      </Carte>
      {aRembourser && (
        <Confirmation
          titre="Marquer comme remboursé"
          libelle="Confirmer le remboursement"
          variante="danger"
          message={<>Confirmez que le paiement de {aRembourser.nom} {aRembourser.prenom} ({formaterAr(aRembourser.montantRecu ?? aRembourser.montant)}, réf. {aRembourser.referenceExterne ?? "—"}) a bien été remboursé chez Papi.</>}
          onConfirmer={async () => { await marquerRembourse(aRembourser.id); await client.invalidateQueries({ queryKey: ["gestion"] }); }}
          onFermer={() => setARembourser(null)}
        />
      )}
    </>
  );
}
