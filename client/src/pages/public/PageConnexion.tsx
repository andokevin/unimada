import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { Alerte } from "../../composants/Alerte";
import { Bouton } from "../../composants/Bouton";
import { Champ } from "../../composants/Champ";
import { Icone } from "../../composants/Icone";
import { Logo } from "../../composants/Logo";
import { PanneauVisuel } from "../../composants/PanneauVisuel";
import { accueilDuRole, useAuth } from "../../contexte/Auth";

// UC01 — S'authentifier : écran partagé sur ordinateur (panneau sombre / formulaire), carte unique sur téléphone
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
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-2">
      <PanneauVisuel
        className="hidden lg:block"
        surtitre="Espace sécurisé"
        titre="Votre dossier universitaire, au même endroit"
        texte="Candidats, étudiants et personnel des universités : une seule connexion pour suivre les concours, les inscriptions et les paiements."
        points={[
          { icone: "concours", titre: "Candidats", texte: "Pièces justificatives, paiement des frais et résultats." },
          { icone: "diplome", titre: "Étudiants", texte: "Matricule, reçus et certificat de scolarité vérifiables." },
          { icone: "batiment", titre: "Personnel", texte: "Concours, candidatures, encaissements et communication." },
        ]}
      >
        <Logo clair />
      </PanneauVisuel>

      <div className="min-h-screen lg:min-h-0 flex flex-col">
        <header className="lg:hidden h-16 px-4 flex items-center bg-surface-lowest border-b border-bordure">
          <Logo />
        </header>
        <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-8 sm:px-6 lg:px-12">
          <div className="w-full max-w-md flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-surface-container text-on-primary-fixed text-label-sm">
                <Icone nom="cadenas" taille={14} /> Connexion sécurisée
              </span>
              <h1 className="text-headline-lg-mobile lg:text-headline-lg text-primary-container mt-2">Se connecter</h1>
              <p className="text-body-lg text-on-surface-variant">Utilisez l'email et le mot de passe de votre compte UniMada.</p>
            </div>

            <form onSubmit={soumettre} className="bg-surface-lowest border border-bordure rounded-xl shadow-carte p-5 sm:p-6 flex flex-col gap-4">
              {erreur && <Alerte type="erreur">{erreur}</Alerte>}
              <Champ label="Adresse email" type="email" autoComplete="email" inputMode="email" required
                value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@exemple.mg" />
              <Champ label="Mot de passe" type="password" autoComplete="current-password" required
                value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
              <Bouton type="submit" taille="lg" pleineLargeur chargement={envoi} iconeApres="flecheDroite">Se connecter</Bouton>
            </form>

            <div className="bg-surface-low border border-bordure rounded-xl p-4 text-body-md text-on-surface-variant">
              <p className="font-titre text-label-lg text-primary-container mb-1">Pas encore de compte ?</p>
              Votre compte candidat est créé au moment où vous vous inscrivez à un concours, depuis la page de votre université.
              <Link to="/#universites" className="mt-2 flex items-center gap-1 min-h-[44px] text-label-md text-secondary">
                Choisir une université <Icone nom="flecheDroite" taille={16} />
              </Link>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <Link to="/" className="inline-flex items-center gap-1 min-h-[44px] text-label-md text-secondary"><Icone nom="flecheGauche" taille={16} /> Retour à l'accueil</Link>
              <Link to="/verifier" className="inline-flex items-center gap-1 min-h-[44px] text-label-md text-secondary"><Icone nom="qr" taille={16} /> Vérifier un document</Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
