import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { useVerification } from "../../api/public";
import { Alerte } from "../../composants/Alerte";
import { Bouton } from "../../composants/Bouton";
import { Champ } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { Conteneur } from "../../composants/MiseEnPagePublique";
import { PanneauVisuel } from "../../composants/PanneauVisuel";
import { FilAriane } from "../../composants/vitrine/Elements";
import { formaterDate } from "../../utils/format";

const TYPES = { RECU: "Reçu de paiement", CERTIFICAT_SCOLARITE: "Certificat de scolarité" } as const;

// UC13 — Vérifier un document (QR code → /verifier/:code, ou saisie du code)
export default function PageVerifier() {
  const { code } = useParams();
  const naviguer = useNavigate();
  const [saisie, setSaisie] = useState(code ?? "");
  const { data, isFetching, error, refetch } = useVerification(code);

  function soumettre(e: FormEvent) {
    e.preventDefault();
    const c = saisie.trim().toUpperCase();
    if (c) naviguer(`/verifier/${encodeURIComponent(c)}`);
  }

  return (
    <Conteneur className="py-4 lg:py-8 flex flex-col gap-4">
      <FilAriane etapes={[{ libelle: "Accueil", vers: "/" }, { libelle: "Vérifier un document" }]} />
      <div className="lg:grid lg:grid-cols-2 rounded-xl overflow-hidden border border-bordure shadow-carte bg-surface-lowest">
        <PanneauVisuel
          className="hidden lg:block"
          surtitre="Service public de vérification"
          titre="Un document UniMada est-il authentique ?"
          texte="Reçus de paiement et certificats de scolarité portent un QR code et un code unique, vérifiables par tout employeur ou organisme."
          points={[
            { icone: "qr", titre: "1. Scannez le QR code", texte: "Avec l'appareil photo d'un téléphone : la page de vérification s'ouvre directement." },
            { icone: "recherche", titre: "2. Ou saisissez le code", texte: "Le code de vérification figure en clair sous le QR code du document." },
            { icone: "bouclier", titre: "3. Comparez", texte: "Le titulaire, le numéro et la date affichés doivent correspondre au document présenté." },
          ]}
        />
        <div className="p-5 sm:p-8 lg:p-10 flex flex-col gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-on-primary-fixed text-label-sm">
              <Icone nom="cadenas" taille={14} /> Vérification en ligne
            </span>
            <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container mt-2">Vérifier un document</h1>
            <p className="text-body-lg text-on-surface-variant lg:hidden">
              Scannez le QR code d'un reçu ou d'un certificat de scolarité, ou saisissez son code de vérification.
            </p>
          </div>

          <form onSubmit={soumettre} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <Champ label="Code de vérification" required value={saisie} onChange={(e) => setSaisie(e.target.value)}
              placeholder="ex : A1B2C3D4E5" autoCapitalize="characters" autoComplete="off"
              className="uppercase tracking-widest tnum" conteneurClassName="flex-1" />
            <Bouton type="submit" taille="lg" icone="recherche">Vérifier</Bouton>
          </form>

          {!code && (
            <div className="rounded-lg bg-surface-low border border-bordure p-4 text-body-md text-on-surface-variant flex items-start gap-3">
              <Icone nom="info" className="text-secondary mt-0.5" />
              Le code comporte 10 caractères (lettres et chiffres). Il est imprimé sous le QR code, en bas du document.
            </div>
          )}
          {code && isFetching && <Chargement texte="Vérification en cours…" />}
          {code && !isFetching && error instanceof ErreurApi && error.statut === 404 && (
            <Alerte type="erreur" titre="Document introuvable">
              Ce code ne correspond à aucun document : il n'a pas été émis par UniMada. Vérifiez la saisie.
            </Alerte>
          )}
          {code && !isFetching && error && !(error instanceof ErreurApi && error.statut === 404) && (
            <ErreurChargement erreur={error} reessayer={refetch} />
          )}
          {code && !isFetching && data && (
            <section className="rounded-xl border-2 border-succes overflow-hidden" aria-live="polite">
              <div className="bg-succes-fond text-succes px-4 py-3 flex items-center gap-2">
                <Icone nom="succes" taille={24} />
                <p className="font-titre text-headline-sm">Document authentique</p>
              </div>
              <dl className="p-4 text-body-md">
                {[
                  ["Type de document", TYPES[data.type] ?? data.type],
                  ["Numéro", data.numero],
                  ["Titulaire", `${data.prenom} ${data.nom}`],
                  ["Établissement", `${data.universite} (${data.sigle})`],
                  ["Émis le", formaterDate(data.emisLe)],
                ].map(([l, v]) => (
                  <div key={l} className="flex items-start justify-between gap-3 py-2.5 border-b border-bordure last:border-0">
                    <dt className="text-on-surface-variant">{l}</dt>
                    <dd className="text-right font-medium text-primary-container tnum">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </Conteneur>
  );
}
