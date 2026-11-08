// FAUX Papi de développement (port 4010) : permet de tester tout le parcours de paiement sans clé Papi.
// Lancer : pnpm faux-papi, puis dans server/.env : PAPI_BASE_URL=http://localhost:4010
// La « page de paiement » propose 3 boutons : succès, échec (solde insuffisant), montant faux (anomalie).
import express from "express";
import { randomUUID } from "node:crypto";

const app = express();
app.use(express.json());
const liens = new Map<string, { corps: Record<string, unknown>; token: string }>();

app.post("/dashboard/api/payment-links", (req, res) => {
  if (!req.header("Token")) return res.status(401).json({ message: "Token manquant" });
  const id = randomUUID();
  const token = randomUUID();
  liens.set(id, { corps: req.body, token });
  res.json({ data: { paymentLink: `http://localhost:4010/payer/${id}`, notificationToken: token, amount: req.body.amount, currency: "MGA" } });
});

app.get("/payer/:id", (req, res) => {
  const l = liens.get(req.params.id);
  if (!l) return res.status(404).send("Lien inconnu ou expiré");
  res.send(`<html><body style="font-family:Arial;max-width:420px;margin:40px auto">
    <h2>Papi (simulation)</h2><p>${l.corps.description}</p><h3>${l.corps.amount} Ar</h3>
    <form method="post" action="/payer/${req.params.id}/SUCCESS"><button>Payer avec MVola (succès)</button></form><br>
    <form method="post" action="/payer/${req.params.id}/FAILED"><button>Solde insuffisant (échec)</button></form><br>
    <form method="post" action="/payer/${req.params.id}/MAUVAIS_MONTANT"><button>Montant différent (anomalie)</button></form>
  </body></html>`);
});

app.post("/payer/:id/:issue", async (req, res) => {
  const l = liens.get(req.params.id);
  if (!l) return res.status(404).send("Lien inconnu");
  const { issue } = req.params;
  const notification = {
    paymentStatus: issue === "FAILED" ? "FAILED" : "SUCCESS", paymentReference: randomUUID(),
    merchantPaymentReference: l.corps.reference, notificationToken: l.token,
    amount: issue === "MAUVAIS_MONTANT" ? Number(l.corps.amount) - 100 : l.corps.amount, currency: "MGA",
    paymentMethod: "MVOLA", message: issue === "FAILED" ? "Solde insuffisant" : null, fee: 0,
    clientName: l.corps.clientName, payerPhone: "+261 34 12 300 01",
  };
  const r = await fetch(String(l.corps.notificationUrl), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(notification) })
    .then((x) => x.status).catch((e) => `erreur ${e}`);
  console.log(`notification ${issue} → ${r}`);
  liens.delete(req.params.id); // un lien Papi ne sert qu'une fois
  res.redirect(String(issue === "FAILED" ? l.corps.failureUrl : l.corps.successUrl));
});

app.listen(4010, () => console.log("Faux Papi sur http://localhost:4010"));
