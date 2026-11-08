-- Exécuté UNE seule fois, au premier démarrage (volume vide).
-- Rôle applicatif NON superutilisateur : la RLS multitenant s'applique à lui.
CREATE ROLE unimada LOGIN PASSWORD 'unimada' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE unimada OWNER unimada;
CREATE DATABASE unimada_test OWNER unimada;
