// Pastilles de statut (forme « pill ») : vert = validé/payé, ambre = en attente, rouge = rejet/échec.
type Ton = "succes" | "alerte" | "danger" | "neutre" | "info";

const TONS: Record<Ton, string> = {
  succes: "bg-succes-fond text-succes border-succes-bord",
  alerte: "bg-alerte-fond text-alerte border-alerte-bord",
  danger: "bg-danger-fond text-danger border-danger-bord",
  neutre: "bg-surface-container text-on-surface-variant border-bordure",
  info: "bg-surface-low text-secondary border-primary-fixe",
};

const STATUTS: Record<string, [string, Ton]> = {
  // Candidature
  EN_ATTENTE_PAIEMENT: ["En attente de paiement", "alerte"],
  PAYEE: ["Payée", "succes"],
  VALIDEE: ["Validée", "succes"],
  REJETEE: ["Rejetée", "danger"],
  ADMIS: ["Admis", "succes"],
  LISTE_ATTENTE: ["Liste d'attente", "alerte"],
  NON_ADMIS: ["Non admis", "danger"],
  // Concours
  BROUILLON: ["Brouillon", "neutre"],
  OUVERT: ["Ouvert", "succes"],
  CLOS: ["Clos", "neutre"],
  RESULTATS_PUBLIES: ["Résultats publiés", "info"],
  // Paiement
  EN_ATTENTE: ["En attente", "alerte"],
  REUSSI: ["Réussi", "succes"],
  ECHOUE: ["Échoué", "danger"],
  ANOMALIE: ["Anomalie", "danger"],
  REMBOURSE: ["Remboursé", "neutre"],
  // Inscription
  ANNULEE: ["Annulée", "danger"],
  // Pièce justificative
  DEPOSEE: ["Déposée", "alerte"],
  REFUSEE: ["Refusée", "danger"],
  MANQUANTE: ["Manquante", "danger"],
  // Publication, question, campagne, université
  PUBLIEE: ["Publiée", "succes"],
  NOUVELLE: ["Nouvelle", "alerte"],
  REPONDUE: ["Répondue", "succes"],
  ARCHIVEE: ["Archivée", "neutre"],
  EN_COURS: ["En cours", "alerte"],
  TERMINEE: ["Terminée", "succes"],
  TERMINEE_AVEC_ERREURS: ["Terminée avec erreurs", "danger"],
  ACTIVE: ["Active", "succes"],
  SUSPENDUE: ["Suspendue", "danger"],
};

export function libelleStatut(statut: string): string {
  return STATUTS[statut]?.[0] ?? statut;
}

interface Props {
  statut: string;
  /** Remplace le libellé déduit du statut. */
  libelle?: string;
  ton?: Ton;
}

export function BadgeStatut({ statut, libelle, ton }: Props) {
  const [lib, t] = STATUTS[statut] ?? [statut, "neutre" as Ton];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-label-md whitespace-nowrap ${TONS[ton ?? t]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {libelle ?? lib}
    </span>
  );
}

/** Pastilles des opérateurs Mobile Money (couleurs de marque, réservées à ces badges). */
export function BadgeOperateur({ methode }: { methode: string | null | undefined }) {
  const styles: Record<string, [string, string]> = {
    MVOLA: ["MVola", "bg-mvola text-black"],
    ORANGE_MONEY: ["Orange Money", "bg-orange text-white"],
    AIRTEL_MONEY: ["Airtel Money", "bg-airtel text-white"],
    CARTE: ["Carte", "bg-surface-inverse text-white"],
  };
  if (!methode || !styles[methode]) return null;
  const [lib, cls] = styles[methode];
  return <span className={`inline-block px-2 py-1 rounded text-label-sm font-bold ${cls}`}>{lib}</span>;
}
