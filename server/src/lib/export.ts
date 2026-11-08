// Génération des exports Excel (.xlsx) et CSV (UC15, RG20).
import ExcelJS from "exceljs";

export type Colonne = { cle: string; titre: string; largeur?: number };

export async function versXlsx(feuille: string, colonnes: Colonne[], lignes: Record<string, unknown>[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "UniMada";
  const ws = wb.addWorksheet(feuille);
  ws.columns = colonnes.map((c) => ({ header: c.titre, key: c.cle, width: c.largeur ?? 18 }));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  lignes.forEach((l) => ws.addRow(l));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

// CSV pour Excel en français : UTF-8 avec BOM, séparateur « ; », champs échappés.
export function versCsv(colonnes: Colonne[], lignes: Record<string, unknown>[]): string {
  const echapper = (v: unknown) => {
    const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const entete = colonnes.map((c) => echapper(c.titre)).join(";");
  const corps = lignes.map((l) => colonnes.map((c) => echapper(l[c.cle])).join(";"));
  return "﻿" + [entete, ...corps].join("\r\n");
}
