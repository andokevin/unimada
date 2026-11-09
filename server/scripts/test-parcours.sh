#!/usr/bin/env bash
# Test de bout en bout de l'API (nécessite : API sur 4000, faux Papi sur 4010, seed exécuté, jq installé).
# Parcours : vitrine → candidature → paiement → résultats → inscription → paiement → certificat → export → isolation.
set -euo pipefail
API=http://localhost:4000/api
PAPI=http://localhost:4010
j() { curl -s -H "Content-Type: application/json" "$@"; }
ok() { echo "✔ $1"; }
connexion() { j -X POST $API/auth/connexion -d "{\"email\":\"$1\",\"motDePasse\":\"Unimada2026!\"}" | jq -r .jeton; }

# Payer via le faux Papi : récupère le lien, simule le clic sur le bouton choisi
# Déposer une pièce justificative (UC21) : $1 jeton, $2 type, $3 champ (candidatureId|inscriptionId), $4 id
PDF=/tmp/piece-test.pdf; printf '%%PDF-1.4\n%%test\n' > $PDF
deposer() { curl -s -H "Authorization: Bearer $1" -F "type=$2" -F "$3=$4" -F "fichier=@$PDF;type=application/pdf" $API/moi/pieces | jq -r .statut; }

payer() { # $1 jeton, $2 corps JSON de la cible, $3 SUCCESS|FAILED|MAUVAIS_MONTANT
  local r url id
  r=$(j -X POST $API/paiements -H "Authorization: Bearer $1" -d "$2")
  url=$(echo "$r" | jq -r .url); id=$(echo "$r" | jq -r .paiementId)
  curl -s -o /dev/null -X POST "$url/$3"
  curl -s -o /dev/null -X POST "$API/paiements/$id/retour" -H "Authorization: Bearer $1"
  sleep 0.5
  j "$API/paiements/$id" -H "Authorization: Bearer $1" | jq -r .statut
}

A=$(curl -s "$API/public/universites")
ok "Annuaire : $(echo "$A" | jq -r '"\(.total) universités, \(.indicateurs.concoursOuverts) concours ouverts"') ; recherche « informatique » → $(curl -s "$API/public/universites?q=informatique" | jq -r '[.universites[].sigle]|join(",")') ; type invalide → $(curl -s "$API/public/universites?type=X" | jq -r .code)"

V=$(curl -s $API/public/u/eni); CONCOURS=$(echo "$V" | jq -r '.concours[0].id')
ok "UC06 vitrine : $(echo "$V" | jq -r .universite.nom) — $(echo "$V" | jq '.concours|length') concours ouverts"

SCO=$(connexion scolarite@eni.mg)
declare -a CANDS
for i in 1 2 3 4; do
  R=$(j -X POST $API/public/u/eni/concours/$CONCOURS/candidatures -d "{\"nom\":\"Candidat$i\",\"prenom\":\"Test\",\"dateNaissance\":\"2007-01-0$i\",
    \"email\":\"candidat$i.$RANDOM@test.mg\",\"telephone\":\"034123000$i\",\"motDePasse\":\"motdepasse$i\",\"serieBac\":\"C\",\"anneeBac\":2026}")
  T=$(echo "$R" | jq -r .jeton); C=$(echo "$R" | jq -r .candidature.id)
  CANDS+=("$T|$C")
  [ "$i" = 4 ] && { S=$(payer "$T" "{\"candidatureId\":\"$C\"}" FAILED); ok "UC08/09 paiement refusé → $S"; }
  S=$(payer "$T" "{\"candidatureId\":\"$C\"}" SUCCESS); ok "UC07 candidature $(echo "$R" | jq -r .candidature.numeroDossier) + UC08/09 paiement → $S"
done

# UC21 : pièces obligatoires (RG26) — sans elles, la validation est refusée
T0=${CANDS[0]%|*}; C0=${CANDS[0]#*|}
ok "RG26 validation sans pièces → $(j -X POST $API/concours/candidatures/$C0/decision -H "Authorization: Bearer $SCO" -d '{"decision":"VALIDEE"}' | jq -r .code)"
for c in "${CANDS[@]}"; do for t in ACTE_NAISSANCE CIN RELEVE_NOTES_BAC DIPLOME_BAC; do deposer "${c%|*}" $t candidatureId "${c#*|}" >/dev/null; done; done
ok "UC21 pièces du candidat 1 : $(j $API/pieces/candidatures/$C0 -H "Authorization: Bearer $SCO" | jq -c '{pieces:(.pieces|length),manquantes}')"

# UC10 : valider, noter, publier
for c in "${CANDS[@]}"; do j -X POST $API/concours/candidatures/${c#*|}/decision -H "Authorization: Bearer $SCO" -d '{"decision":"VALIDEE"}' >/dev/null; done
NOTES=$(printf '%s\n' "${CANDS[@]}" | awk -F'|' 'BEGIN{n[1]=15;n[2]=12;n[3]=8;n[4]=17} {printf "%s{\"candidatureId\":\"%s\",\"note\":%s}", (NR>1?",":""), $2, n[NR]}')
CL=$(j -X PUT $API/concours/$CONCOURS/notes -H "Authorization: Bearer $SCO" -d "{\"notes\":[${NOTES}]}")
ok "UC10 classement : $(echo "$CL" | jq -r '[.[] | "\(.rang):\(.statut)"] | join(" ")')"
ok "UC10 publication : $(j -X POST $API/concours/$CONCOURS/resultats -H "Authorization: Bearer $SCO" | jq -c .)"

# UC11 : le 1er candidat (admis) s'inscrit puis paie
T1=${CANDS[0]%|*}; C1=${CANDS[0]#*|}
I=$(j -X POST $API/moi/inscriptions -H "Authorization: Bearer $T1" -d "{\"candidatureId\":\"$C1\",\"sexe\":\"M\",\"lieuNaissance\":\"Fianarantsoa\",\"nationalite\":\"Malagasy\",\"etablissementOrigine\":\"Lycée Raherivelo\",\"adresse\":\"Lot II A Fianarantsoa\",\"contactUrgence\":\"Parent 0340000000\"}" | jq -r .id)
ok "RG26 paiement inscription sans pièces → $(j -X POST $API/paiements -H "Authorization: Bearer $T1" -d "{\"inscriptionId\":\"$I\"}" | jq -r .code)"
deposer "$T1" PHOTO_IDENTITE inscriptionId "$I" >/dev/null; deposer "$T1" FICHE_INSCRIPTION_SIGNEE inscriptionId "$I" >/dev/null
ok "UC11 inscription + paiement → $(payer "$T1" "{\"inscriptionId\":\"$I\"}" SUCCESS)"
D=$(j $API/moi/dossier -H "Authorization: Bearer $T1")
ok "UC12 matricule $(echo "$D" | jq -r '.inscriptions[0].matricule'), documents : $(echo "$D" | jq -r '[.documents[].type]|join(", ")')"
CODE=$(echo "$D" | jq -r '.documents[] | select(.type=="CERTIFICAT_SCOLARITE") | .codeVerification')
ok "UC13 vérification $CODE : $(curl -s $API/public/verifier/$CODE | jq -r '"\(.type) — \(.prenom) \(.nom) — \(.sigle)"')"

# UC14 / UC15
ok "UC14 tableau de bord : $(j $API/gestion/tableau-de-bord -H "Authorization: Bearer $SCO" | jq -c '{candidatures,admis,etudiantsInscrits,totalEncaisse}')"
curl -s -o /tmp/candidats.xlsx -H "Authorization: Bearer $SCO" "$API/gestion/listes/candidats/export?format=xlsx&concoursId=$CONCOURS"
curl -s -o /tmp/etudiants.csv -H "Authorization: Bearer $SCO" "$API/gestion/listes/etudiants/export?format=csv"
ok "UC15 exports : $(file -b /tmp/candidats.xlsx | cut -c1-30) / $(head -c 80 /tmp/etudiants.csv | tr '\n' ' ')"

# Isolation multitenant : la scolarité de l'IST ne voit RIEN de l'ENI
IST=$(connexion scolarite@ist.mg)
ok "MULTITENANT IST → candidats : $(j $API/gestion/listes/candidats -H "Authorization: Bearer $IST" | jq length), concours ENI : $(j $API/concours/$CONCOURS -H "Authorization: Bearer $IST" | jq -r .code)"
