import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { Alerte } from "../../composants/Alerte";
import { Bouton } from "../../composants/Bouton";
import { Champ } from "../../composants/Champ";
import { Icone } from "../../composants/Icone";
import { Logo } from "../../composants/Logo";
import { accueilDuRole, useAuth } from "../../contexte/Auth";

// UC01 — S'authentifier
export default function PageConnexion() {
  const { utilisateur, connecter } = useAuth();
  const naviguer = useNavigate();
  const location = useLocation();
  const depuis = (location.state as { depuis?: string } | null)?.depuis;
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur) return <Navigate to={depuis ?? accueilDuRole(utilisateur.role)} replace />;

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const u = await connecter(email.trim(), motDePasse);
      naviguer(depuis ?? accueilDuRole(u.role), { replace: true });
    } catch (err) {
      setErreur(messageErreur(err));
      setEnvoi(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <header className="h-16 px-4 flex items-center bg-surface-lowest border-b border-bordure">
        <Logo sousTitre="Connexion" />
      </header>
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-8">
        <div className="w-full max-w-md flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-primary-fixe text-on-primary-fixed text-label-sm">
              <Icone nom="cadenas" taille={14} /> Espace sécurisé
            </span>
            <h1 className="text-headline-lg text-on-surface mt-2">Se connecter</h1>
            <p className="text-body-md text-on-surface-variant">
              Candidats, étudiants et personnel des universités : utilisez l'email et le mot de passe de votre compte.
            </p>
          </div>

          <form onSubmit={soumettre} className="bg-surface-lowest border border-bordure rounded-lg shadow-carte p-4 flex flex-col gap-4">
            {erreur && <Alerte type="erreur">{erreur}</Alerte>}
            <Champ
              label="Adresse email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nom@exemple.mg"
            />
            <Champ
              label="Mot de passe"
              type="password"
              autoComplete="current-password"
              required
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
            />
            <Bouton type="submit" taille="lg" pleineLargeur chargement={envoi} iconeApres="flecheDroite">
              Se connecter
            </Bouton>
          </form>

          <p className="text-body-sm text-on-surface-variant text-center">
            Pas encore de compte ? Votre compte candidat est créé quand vous vous inscrivez à un concours depuis la page de
            votre université.
          </p>
          <Link to="/" className="self-center inline-flex items-center gap-1 min-h-[44px] text-label-lg text-secondary">
            <Icone nom="flecheGauche" taille={16} /> Retour à l'accueil
          </Link>
        </div>
      </main>
    </div>
  );
}
