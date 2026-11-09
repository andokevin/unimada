import { useDossier } from "../../api/espace";
import { LienBouton } from "../../composants/Bouton";
import { Chargement, ErreurChargement, EtatVide } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { CarteBlanche, TitreEspace } from "../../composants/espace/Blocs";
import { formaterDate } from "../../utils/format";

// UC12 — documents officiels (reçus, certificat de scolarité) : ouverture de la version imprimable A4
export default function PageMesDocuments() {
  const { data: d, isPending, error, refetch } = useDossier();
  if (isPending) return <Chargement />;
  if (error) return <ErreurChargement erreur={error} reessayer={refetch} />;

  return (
    <>
      <TitreEspace titre="Mes documents officiels" sousTitre="Chaque document porte un QR code et un code de vérification publics." />
      {d.documents.length === 0 ? (
        <CarteBlanche><EtatVide icone="document" titre="Aucun document pour l'instant">Vos reçus et votre certificat de scolarité apparaîtront ici après paiement.</EtatVide></CarteBlanche>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
          {d.documents.map((doc) => {
            const certificat = doc.type === "CERTIFICAT_SCOLARITE";
            return (
              <li key={doc.id}>
                <CarteBlanche className="h-full flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <span className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${certificat ? "bg-primary-container text-tertiary-fixe" : "bg-surface-low text-secondary"}`}>
                      <Icone nom={certificat ? "diplome" : "document"} taille={24} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-headline-sm text-primary-container">{certificat ? "Certificat de scolarité" : "Reçu de paiement"}</h2>
                      <p className="text-body-sm text-on-surface-variant tnum">{doc.numero} · émis le {formaterDate(doc.emisLe)}</p>
                    </div>
                  </div>
                  <p className="inline-flex items-center gap-2 text-body-sm text-on-surface-variant">
                    <Icone nom="qr" taille={16} className="text-secondary" /> Code de vérification <strong className="text-primary-container tnum tracking-widest">{doc.codeVerification}</strong>
                  </p>
                  <LienBouton to={`/espace/documents/${doc.id}`} variante={certificat ? "institutionnel" : "secondaire"} icone="imprimer" pleineLargeur className="mt-auto">
                    Ouvrir et imprimer
                  </LienBouton>
                </CarteBlanche>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
