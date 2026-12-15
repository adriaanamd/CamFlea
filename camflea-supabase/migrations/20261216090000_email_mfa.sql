BEGIN;

CREATE TABLE IF NOT EXISTS public.marketplace_email_mfa_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.marketplace_email_mfa_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash BYTEA NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  verification_token_hash BYTEA,
  verification_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_email_mfa_challenges_user_created_idx
  ON public.marketplace_email_mfa_challenges (user_id, created_at DESC);

REVOKE ALL ON public.marketplace_email_mfa_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.marketplace_email_mfa_challenges FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.marketplace_email_mfa_settings TO service_role;
GRANT ALL ON public.marketplace_email_mfa_challenges TO service_role;

CREATE OR REPLACE FUNCTION public.marketplace_email_mfa_status(_token TEXT DEFAULT NULL)
RETURNS TABLE(enabled BOOLEAN, verified BOOLEAN)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
  SELECT
    COALESCE(settings.enabled, false),
    COALESCE(
      settings.enabled
      AND challenge.verification_token_hash = digest(_token, 'sha256')
      AND challenge.verification_expires_at > now(),
      false
    )
  FROM (SELECT auth.uid() AS user_id) AS caller
  LEFT JOIN public.marketplace_email_mfa_settings AS settings
    ON settings.user_id = caller.user_id
  LEFT JOIN LATERAL (
    SELECT verification_token_hash, verification_expires_at
    FROM public.marketplace_email_mfa_challenges
    WHERE user_id = caller.user_id
      AND verification_token_hash IS NOT NULL
    ORDER BY consumed_at DESC NULLS LAST, created_at DESC
    LIMIT 1
  ) AS challenge ON true
  WHERE caller.user_id IS NOT NULL;
$$;

CREATE OR REPLACE FUNCTION public.marketplace_set_email_mfa_enabled(_enabled BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  caller_id UUID := auth.uid();
  confirmed_at TIMESTAMPTZ;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Sign in to manage email verification';
  END IF;

  IF _enabled THEN
    SELECT email_confirmed_at INTO confirmed_at
    FROM auth.users
    WHERE id = caller_id;
    IF confirmed_at IS NULL THEN
      RAISE EXCEPTION 'Confirm your email before enabling email verification';
    END IF;
  END IF;

  INSERT INTO public.marketplace_email_mfa_settings (user_id, enabled, updated_at)
  VALUES (caller_id, _enabled, now())
  ON CONFLICT (user_id) DO UPDATE
  SET enabled = EXCLUDED.enabled, updated_at = now();

  IF NOT _enabled THEN
    DELETE FROM public.marketplace_email_mfa_challenges
    WHERE user_id = caller_id;
  END IF;
  RETURN _enabled;
END;
$$;

CREATE OR REPLACE FUNCTION public.marketplace_create_email_mfa_challenge(_code TEXT)
RETURNS TABLE(challenge_id UUID, expires_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  caller_id UUID := auth.uid();
  confirmed_at TIMESTAMPTZ;
  new_id UUID;
  new_expiry TIMESTAMPTZ := now() + interval '10 minutes';
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Sign in to continue';
  END IF;
  IF _code !~ '^[0-9]{6}$' THEN
    RAISE EXCEPTION 'The verification code must contain six digits';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.marketplace_email_mfa_settings
    WHERE user_id = caller_id AND enabled
  ) THEN
    RAISE EXCEPTION 'Email verification is not enabled';
  END IF;

  SELECT email_confirmed_at INTO confirmed_at
  FROM auth.users
  WHERE id = caller_id;
  IF confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Confirm your email before using email verification';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.marketplace_email_mfa_challenges
    WHERE user_id = caller_id
      AND consumed_at IS NULL
      AND created_at > now() - interval '45 seconds'
  ) THEN
    RAISE EXCEPTION 'Wait before requesting another verification code';
  END IF;

  DELETE FROM public.marketplace_email_mfa_challenges
  WHERE user_id = caller_id;

  INSERT INTO public.marketplace_email_mfa_challenges (
    user_id, code_hash, expires_at
  )
  VALUES (caller_id, digest(_code, 'sha256'), new_expiry)
  RETURNING id INTO new_id;

  RETURN QUERY SELECT new_id, new_expiry;
END;
$$;

CREATE OR REPLACE FUNCTION public.marketplace_verify_email_mfa_challenge(
  _challenge_id UUID,
  _code TEXT
)
RETURNS TABLE(verified BOOLEAN, verification_token TEXT, expires_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  caller_id UUID := auth.uid();
  challenge_row public.marketplace_email_mfa_challenges%ROWTYPE;
  token TEXT;
  token_expiry TIMESTAMPTZ := now() + interval '12 hours';
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Sign in to continue';
  END IF;

  SELECT * INTO challenge_row
  FROM public.marketplace_email_mfa_challenges
  WHERE id = _challenge_id AND user_id = caller_id
  FOR UPDATE;

  IF NOT FOUND OR challenge_row.consumed_at IS NOT NULL
    OR challenge_row.expires_at <= now()
    OR challenge_row.attempts >= 5 THEN
    RETURN QUERY SELECT false, NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF _code !~ '^[0-9]{6}$' OR challenge_row.code_hash <> digest(_code, 'sha256') THEN
    UPDATE public.marketplace_email_mfa_challenges
    SET attempts = attempts + 1
    WHERE id = _challenge_id;
    RETURN QUERY SELECT false, NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  token := gen_random_uuid()::TEXT || '-' || gen_random_uuid()::TEXT;
  UPDATE public.marketplace_email_mfa_challenges
  SET consumed_at = now(),
      verification_token_hash = digest(token, 'sha256'),
      verification_expires_at = token_expiry
  WHERE id = _challenge_id;

  RETURN QUERY SELECT true, token, token_expiry;
END;
$$;

REVOKE ALL ON FUNCTION public.marketplace_email_mfa_status(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marketplace_set_email_mfa_enabled(BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marketplace_create_email_mfa_challenge(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marketplace_verify_email_mfa_challenge(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marketplace_email_mfa_status(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_set_email_mfa_enabled(BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_create_email_mfa_challenge(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_verify_email_mfa_challenge(UUID, TEXT) TO authenticated;

COMMIT;
