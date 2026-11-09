import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { useDocument } from "../../api/espace";
import type { DocumentDetail } from "../../api/types";
import { BadgeOperateur } from "../../composants/BadgeStatut";
import { LigneInfo } from "../../composants/Carte";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { BarreImpression, ChampOfficiel, FeuilleA4, TitreDocument } from "../../composants/FeuilleA4";
import { Icone } from "../../composants/Icone";
import { formaterAr, formaterDate, formaterDateHeure, libelleNiveau } from "../../utils/format";

// UC12 — reçu ou certificat de scolarité imprimable, avec QR code de vérification (UC13)
export default function PageDocument() {
  const { id = "" } = useParams();
  const { data: d, isPending, error, refetch } = useDocument(id);
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;
  const certificat = d.type === "CERTIFICAT_SCOLARITE";

  return (
    <>
      <BarreImpression libelle="Imprimer le document" />
      <FeuilleA4 universite={d.universite} sigle={d.sigle}>
        <p className="text-right text-label-md tnum mb-3">Réf. : <strong>{d.numero}</strong></p>
        {certificat ? <Certificat d={d} /> : <Recu d={d} />}
        <Verification code={d.codeVerification} />
      </FeuilleA4>
    </>
  );
}

function Certificat({ d }: { d: DocumentDetail }) {
  const i = d.inscription;
  return (
    <>
      <TitreDocument titre="Certificat de scolarité" sousTitre={i ? `Année universitaire ${i.anneeUniversitaire}` : undefined} />
      <p className="text-body-lg mb-4">Le responsable du service de la scolarité de l'établissement {d.universite} certifie que :</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        <ChampOfficiel libelle="Nom et prénoms" valeur={`${d.titulaire.nom} ${d.titulaire.prenom}`} large />
        <ChampOfficiel libelle="Né(e) le" valeur={formaterDate(d.titulaire.dateNaissance)} />
        <ChampOfficiel libelle="Numéro matricule" valeur={i?.matricule} />
      </div>
      <p className="flex items-center gap-2 text-label-lg text-succes mb-3">
        <Icone nom="succes" taille={18} /> est régulièrement inscrit(e) pour l'année universitaire {i?.anneeUniversitaire}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
        <ChampOfficiel libelle="Niveau" valeur={libelleNiveau(i?.niveau)} />
        <ChampOfficiel libelle="Parcours" valeur={i?.parcours} />
      </div>
      <p className="text-body-md italic mb-2">« En foi de quoi, le présent certificat lui est délivré pour servir et valoir ce que de droit. »</p>
      <p className="text-right text-body-md mb-4">Délivré le {formaterDate(d.emisLe)}</p>
    </>
  );
}

function Recu({ d }: { d: DocumentDetail }) {
  const p = d.paiement;
  return (
    <>
      <TitreDocument titre="Reçu de paiement" sousTitre="Paiement Mobile Money confirmé" />
      <div className="mb-4">
        <LigneInfo libelle="Reçu de" valeur={`${d.titulaire.nom} ${d.titulaire.prenom}`} />
        <LigneInfo libelle="Objet" valeur={p?.objet === "FRAIS_INSCRIPTION" ? "Frais d'inscription" : "Frais de concours"} />
        {d.inscription?.matricule && <LigneInfo libelle="Matricule" valeur={d.inscription.matricule} />}
        <LigneInfo libelle="Moyen de paiement" valeur={p?.methode ? <BadgeOperateur methode={p.methode} /> : "Mobile Money"} />
        <LigneInfo libelle="Référence de la transaction" valeur={p?.reference ?? "—"} />
        <LigneInfo libelle="Date de confirmation" valeur={formaterDateHeure(p?.confirmeLe)} />
      </div>
      <div className="flex items-center justify-between bg-succes-fond border border-succes-bord rounded-lg px-4 py-3 mb-4">
        <span className="text-label-lg text-succes">Montant payé</span>
        <span className="text-headline-lg text-succes tnum">{formaterAr(p?.montant)}</span>
      </div>
    </>
  );
}

function Verification({ code }: { code: string }) {
  const url = `${window.location.origin}/verifier/${code}`;
  return (
    <div className="saut-eviter flex items-center gap-4 bg-surface-low border border-bordure rounded-lg p-4 mt-4">
      <QRCodeSVG value={url} size={104} level="M" marginSize={1} className="shrink-0 bg-surface-lowest" />
      <div className="min-w-0">
        <p className="text-label-lg">Document vérifiable</p>
        <p className="text-body-sm text-on-surface-variant">Scannez le QR code ou saisissez le code sur</p>
        <p className="text-body-sm text-secondary break-all">{window.location.origin}/verifier</p>
        <p className="text-label-lg tnum tracking-widest mt-1">Code : {code}</p>
      </div>
    </div>
  );
}
