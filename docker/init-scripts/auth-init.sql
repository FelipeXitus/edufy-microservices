-- Script de inicialização para o banco de dados Auth
-- Cria extensões e o schema; as tabelas são gerenciadas pelas migrations Kysely

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SCHEMA IF NOT EXISTS auth;
