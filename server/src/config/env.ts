import "dotenv/config";
import { z } from "zod";

// La configuration est validée au démarrage : le serveur refuse de démarrer si une variable manque.
const schema = z.object({
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  FRONT_URL: z.string().url(),
  PUBLIC_URL: z.string().url(),
  PAPI_BASE_URL: z.string().url().default("https://app.papi.mg"),
  PAPI_API_KEY: z.string().default(""),
  PAPI_MODE_TEST: z.string().default("true").transform((v) => v !== "false"),
  BREVO_API_KEY: z.string().default(""),
  BREVO_SENDER_EMAIL: z.string().email().default("no-reply@unimada.mg"),
  BREVO_SENDER_NAME: z.string().default("UniMada"),
  UPLOAD_DIR: z.string().default("./uploads"), // fichiers des pièces justificatives
});

export const env = schema.parse(process.env);
