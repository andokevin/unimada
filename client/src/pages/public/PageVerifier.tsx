import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ErreurApi } from "../../api/client";
import { useVerification } from "../../api/public";
import { Alerte } from "../../composants/Alerte";
import { Bouton } from "../../composants/Bouton";
import { LigneInfo } from "../../composants/Carte";
import { Champ } from "../../composants/Champ";
import { Chargement, ErreurChargement } from "../../composants/Chargement";
import { Icone } from "../../composants/Icone";
import { Bloc } from "../../composants/vitrine/Elements";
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
    <div className="flex flex-col gap-4">
      <div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixe text-on-primary-fixed text-label-sm">
          <Icone nom="cadenas" taille={14} /> Service public de vérification
        </span>
        <h1 className="text-headline-lg text-on-surface mt-2">Vérifier un document</h1>
        <p className="text-body-md text-on-surface-variant">
          Scannez le QR code d'un reçu ou d'un certificat de scolarité UniMada, ou saisissez son code de vérification.
        </p>
      </div>

      <Bloc>
        <form onSubmit={soumettre} className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <Champ
            label="Code de vérification"
            required
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder="ex : A1B2C3D4E5"
            autoCapitalize="characters"
            autoComplete="off"
            className="uppercase tracking-widest tnum"
            conteneurClassName="flex-1"
          />
          <Bouton type="submit" taille="lg" icone="recherche">Vérifier</Bouton>
        </form>
      </Bloc>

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
        <section className="bg-surface-lowest rounded-xl border-2 border-succes shadow-carte overflow-hidden">
          <div className="bg-succes-fond text-succes px-4 py-3 flex items-center gap-2">
            <Icone nom="succes" taille={24} />
            <p className="text-headline-sm">Document authentique</p>
          </div>
          <div className="p-4">
            <LigneInfo libelle="Type de document" valeur={TYPES[data.type] ?? data.type} />
            <LigneInfo libelle="Numéro" valeur={data.numero} />
            <LigneInfo libelle="Titulaire" valeur={`${data.prenom} ${data.nom}`} />
            <LigneInfo libelle="Université" valeur={`${data.universite} (${data.sigle})`} />
            <LigneInfo libelle="Émis le" valeur={formaterDate(data.emisLe)} />
          </div>
        </section>
      )}
    </div>
  );
}
