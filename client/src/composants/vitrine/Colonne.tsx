import type { ConcoursResume, UniversitePublique } from "../../api/types";
import { formaterAr, formaterDate, libelleNiveau, urlExterne } from "../../utils/format";
import { LienBouton } from "../Bouton";
import { Icone, type NomIcone } from "../Icone";
import { joursAvant, lienCarte, ModesPaiement } from "./Elements";

const carte = "bg-surface-lowest rounded-xl border border-bordure shadow-carte p-4 lg:p-5";

/** Concours ouvert mis en avant : celui dont la clôture est la plus proche. */
export function CarteConcoursPrincipal({ slug, concours, autres }: { slug: string; concours: ConcoursResume; autres: number }) {
  const c = concours;
  const j = joursAvant(c.dateCloture);
  return (
    <section className={`${carte} flex flex-col gap-4`} aria-labelledby="concours-principal">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-tertiary-fixe text-label-sm uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixe" aria-hidden="true" /> Inscriptions ouvertes
        </span>
        {j >= 0 && <span className="px-2.5 py-1 rounded-full bg-alerte-fond text-alerte text-label-sm">J-{j} avant clôture</span>}
      </div>
      <div>
        <h2 id="concours-principal" className="text-headline-md text-primary-container">{c.titre}</h2>
        <p className="text-body-sm text-on-surface-variant">{libelleNiveau(c.niveau)}{c.parcours ? ` · ${c.parcours}` : ""} · {c.anneeUniversitaire}</p>
      </div>
      <dl className="bg-surface-low rounded-lg p-3 text-body-md divide-y divide-bordure">
        {[
          ["Frais de concours", <span className="font-titre font-bold text-headline-sm text-primary-container tnum">{formaterAr(c.fraisConcours)}</span>],
          ["Clôture des inscriptions", <span className="text-danger font-medium">{formaterDate(c.dateCloture)}</span>],
          ["Date de l'épreuve", formaterDate(c.dateEpreuve)],
          ["Places", c.nbPlaces],
        ].map(([l, v]) => (
          <div key={l as string} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
            <dt className="text-on-surface-variant">{l}</dt>
            <dd className="text-right text-primary-container tnum">{v}</dd>
          </div>
        ))}
      </dl>
      <ModesPaiement titre="Règlement en ligne :" />
      <LienBouton to={`/u/${slug}/concours/${c.id}`} taille="lg" pleineLargeur icone="succes" iconeApres="flecheDroite">
        Postuler au concours
      </LienBouton>
      <p className="text-body-sm text-on-surface-variant text-center">
        Dossier déposé en ligne, reçu de paiement vérifiable par QR code.
        {autres > 0 && <> <a href="#concours" className="text-secondary underline">Voir les {autres + 1} concours</a></>}
      </p>
    </section>
  );
}

export function EncartVerifier({ sigle }: { sigle?: string }) {
  return (
    <section className={`${carte} flex flex-col gap-3`}>
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-lg bg-surface-low text-secondary flex items-center justify-center shrink-0"><Icone nom="bouclier" /></span>
        <div>
          <h2 className="text-headline-sm text-primary-container">Documents vérifiables</h2>
          <p className="text-body-sm text-on-surface-variant">QR code et code de vérification</p>
        </div>
      </div>
      <p className="text-body-md text-on-surface-variant">
        Les reçus et certificats de scolarité délivrés{sigle ? ` par l'${sigle}` : ""} via UniMada portent un code que tout
        employeur ou organisme peut vérifier en ligne.
      </p>
      <LienBouton to="/verifier" variante="secondaire" pleineLargeur icone="qr">Vérifier un document</LienBouton>
    </section>
  );
}

export function CarteContact({ u }: { u: UniversitePublique }) {
  const lignes: { icone: NomIcone; contenu: JSX.Element }[] = [];
  if (u.adresse) lignes.push({ icone: "lieu", contenu: <a href={lienCarte(u.adresse)} target="_blank" rel="noopener noreferrer" className="hover:text-secondary">{u.adresse} <span className="text-secondary">(voir sur la carte)</span></a> });
  if (u.telephoneContact) lignes.push({ icone: "telephone", contenu: <a href={`tel:${u.telephoneContact.replace(/\s/g, "")}`} className="tnum hover:text-secondary">{u.telephoneContact}</a> });
  if (u.emailContact) lignes.push({ icone: "email", contenu: <a href={`mailto:${u.emailContact}`} className="break-all hover:text-secondary">{u.emailContact}</a> });
  if (u.siteWeb) lignes.push({ icone: "web", contenu: <a href={urlExterne(u.siteWeb)} target="_blank" rel="noopener noreferrer" className="text-secondary break-all">{u.siteWeb.replace(/^https?:\/\//, "")}</a> });
  if (lignes.length === 0) return null;
  return (
    <section className={carte} aria-labelledby="titre-contact">
      <h2 id="titre-contact" className="text-headline-sm text-primary-container mb-3">Secrétariat & scolarité</h2>
      <ul className="flex flex-col gap-2 text-body-md text-on-surface">
        {lignes.map((l, i) => (
          <li key={i} className="flex items-start gap-2 min-h-[32px]"><Icone nom={l.icone} taille={18} className="text-secondary mt-0.5" />{l.contenu}</li>
        ))}
      </ul>
      <a href="#question" className="mt-3 inline-flex items-center gap-1 min-h-[44px] text-label-md text-secondary">
        Poser une question à l'université <Icone nom="flecheDroite" taille={16} />
      </a>
    </section>
  );
}
