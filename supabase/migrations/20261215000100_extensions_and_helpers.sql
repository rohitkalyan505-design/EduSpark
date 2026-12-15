-- ============================================================================
-- EduSpark Phase 3 — Migration 00100: Extensions and helper functions
-- ============================================================================
-- This migration enables the trigram extension used by search indexes and
-- creates the two shared trigger functions used by later migrations.
-- It contains no application data and is safe to run on a fresh database.
-- ============================================================================

-- Trigram search support for resources.title and questions.prompt_text.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Maintain updated_at on mutable tables.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

-- Keep audit_logs append-only. UPDATE and DELETE are blocked.
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only; % is not allowed', TG_OP;
END;
$$;
