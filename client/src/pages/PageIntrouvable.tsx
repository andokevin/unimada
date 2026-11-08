import { LienBouton } from "../composants/Bouton";
import { EtatVide } from "../composants/Chargement";

export default function PageIntrouvable({ message = "Cette page n'existe pas ou a été déplacée." }: { message?: string }) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 gap-4">
      <EtatVide icone="attention" titre="Page introuvable">{message}</EtatVide>
      <LienBouton to="/" variante="secondaire" icone="flecheGauche">Retour à l'accueil</LienBouton>
    </div>
  );
}
