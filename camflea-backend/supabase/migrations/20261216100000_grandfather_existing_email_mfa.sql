BEGIN;

-- Email MFA is opt-in for accounts that existed before this rollout.
CREATE TABLE IF NOT EXISTS public.marketplace_email_mfa_rollout (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.marketplace_email_mfa_rollout (id)
VALUES (true)
ON CONFLICT (id) DO NOTHING;

REVOKE ALL ON public.marketplace_email_mfa_rollout FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.marketplace_email_mfa_rollout TO service_role;

-- Any setting created while MFA was being tested belongs to an existing account.
-- Clear it so the rollout cannot interrupt users who already had an account.
UPDATE public.marketplace_email_mfa_settings AS settings
SET enabled = false,
    updated_at = now()
FROM auth.users AS users
CROSS JOIN public.marketplace_email_mfa_rollout AS rollout
WHERE settings.user_id = users.id
  AND settings.enabled
  AND users.created_at < rollout.started_at;

DELETE FROM public.marketplace_email_mfa_challenges AS challenges
USING auth.users AS users,
      public.marketplace_email_mfa_rollout AS rollout
WHERE challenges.user_id = users.id
  AND users.created_at < rollout.started_at;

COMMIT;
