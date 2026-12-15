-- ============================================================================
-- EduSpark Phase 3 — Migration 00700: Platform Management (6 tables)
-- ============================================================================
-- Domain 6 of the approved 47-table schema. Payments and entitlements are
-- separate records. The fixed price (INR 59.00) is enforced by a CHECK
-- constraint, while access duration stays configurable through expires_at.
-- ============================================================================

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  category TEXT NOT NULL
    CHECK (category IN ('approval', 'study_reminder', 'exam_update', 'payment', 'system')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  amount_inr NUMERIC(10, 2) NOT NULL DEFAULT 59.00,
  currency TEXT NOT NULL DEFAULT 'INR',
  provider TEXT NOT NULL,
  provider_order_id TEXT,
  provider_payment_id TEXT,
  transaction_status TEXT NOT NULL DEFAULT 'initiated'
    CHECK (transaction_status IN ('initiated', 'verified', 'failed', 'refunded')),
  verification_payload JSONB,
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  refund_status TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT payments_fixed_price_59_inr CHECK (amount_inr = 59.00 AND currency = 'INR'),
  CONSTRAINT payments_verified_requires_paid_at
    CHECK (transaction_status <> 'verified' OR paid_at IS NOT NULL),
  UNIQUE (provider, provider_payment_id)
);

CREATE TABLE public.access_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  payment_id UUID
    REFERENCES public.payments(id) ON DELETE SET NULL ON UPDATE CASCADE,
  entitlement_status TEXT NOT NULL DEFAULT 'active'
    CHECK (entitlement_status IN ('active', 'revoked', 'expired')),
  duration_policy TEXT NOT NULL DEFAULT 'configurable'
    CHECK (duration_policy IN ('configurable', 'btech_course', 'lifetime')),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  granted_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT access_entitlements_expiry_after_start
    CHECK (expires_at IS NULL OR expires_at > starts_at)
);

CREATE TABLE public.support_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  contact_email TEXT NOT NULL,
  category TEXT NOT NULL
    CHECK (category IN ('content_report', 'account_deletion', 'payment', 'bug', 'general')),
  related_entity_type TEXT,
  related_entity_id UUID,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
  resolved_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  actor_role TEXT,
  action TEXT NOT NULL,
  target_table TEXT,
  target_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID
    REFERENCES public.profiles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX notifications_recipient_read_created_idx
  ON public.notifications (recipient_profile_id, is_read, created_at DESC);

CREATE INDEX payments_profile_status_idx
  ON public.payments (profile_id, transaction_status);

CREATE INDEX access_entitlements_profile_status_idx
  ON public.access_entitlements (profile_id, entitlement_status);
CREATE INDEX access_entitlements_payment_id_idx
  ON public.access_entitlements (payment_id);

CREATE INDEX support_requests_profile_id_idx ON public.support_requests (profile_id);
CREATE INDEX support_requests_status_idx ON public.support_requests (status);

CREATE INDEX audit_logs_created_at_action_idx
  ON public.audit_logs (created_at DESC, action);
CREATE INDEX audit_logs_actor_created_at_idx
  ON public.audit_logs (actor_profile_id, created_at DESC);

DROP TRIGGER IF EXISTS access_entitlements_set_updated_at ON public.access_entitlements;
CREATE TRIGGER access_entitlements_set_updated_at
  BEFORE UPDATE ON public.access_entitlements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS system_settings_set_updated_at ON public.system_settings;
CREATE TRIGGER system_settings_set_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS audit_logs_prevent_update_delete ON public.audit_logs;
CREATE TRIGGER audit_logs_prevent_update_delete
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();
