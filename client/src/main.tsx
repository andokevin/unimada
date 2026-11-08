import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ErreurApi } from "./api/client";
import { FournisseurAuth } from "./contexte/Auth";
import App from "./App";
import "./index.css";

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false, // économise la bande passante en 3G
      // On ne réessaie que les erreurs réseau ou serveur, jamais une 4xx (droits, introuvable…).
      retry: (n, e) => n < 2 && !(e instanceof ErreurApi && e.statut >= 400 && e.statut < 500),
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <FournisseurAuth>
          <App />
        </FournisseurAuth>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
