/*
# Trial and two-tier subscription model

1. Overview
   Moves billing from a single paid tier to: a 14-day free trial on signup,
   then Standard ($9/mo) or Pro ($19/mo). The users table gains an
   `account_status` column plus trial timestamps; existing single-tier
   `subscription_status` column is kept in sync for compatibility but is no
   longer the source of truth.
2. Modified Tables
   - `users`:
     - `account_status` text NOT NULL DEFAULT 'trialing', one of:
       'trialing', 'active_standard', 'active_pro', 'trial_expired',
       'canceled'.
     - `trial_started_at` timestamptz (when the 14-day trial began).
     - `trial_ends_at` timestamptz (trial end; 14 days after start).
   - Existing rows are backfilled: former paying users ('active') become
     'active_pro'; everyone else starts a fresh 14-day trial starting now.
3. Security
   - No policy changes. Column privileges already cover UPDATE on users.
   - Free-plan limit triggers now apply only to accounts whose
     `account_status` is 'trial_expired' or 'canceled'. Trial, Standard and
     Pro accounts are not limited by the 1-project / 10-task rules.
4. Functions
   - `handle_new_user`: new profiles start as 'trialing' with a 14-day trial
     window.
   - `enforce_project_limits` / `enforce_task_limits`: rewritten to read
     `account_status`.
*/

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS account_status text
  NOT NULL DEFAULT 'trialing'
  CHECK (account_status IN ('trialing','active_standard','active_pro','trial_expired','canceled'));

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;

-- Backfill: paying users keep full access as Pro; others get a fresh trial.
UPDATE public.users
SET account_status = CASE WHEN subscription_status = 'active' THEN 'active_pro' ELSE 'trialing' END,
    trial_started_at = coalesce(trial_started_at, now()),
    trial_ends_at = coalesce(trial_ends_at, now() + interval '14 days');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (
    id, email, name, preferred_language,
    account_status, trial_started_at, trial_ends_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    coalesce(NEW.raw_user_meta_data ->> 'name', ''),
    coalesce(NEW.raw_user_meta_data ->> 'preferred_language', 'en'),
    'trialing',
    now(),
    now() + interval '14 days'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_project_limits()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  account_status text;
  active_count integer;
BEGIN
  SELECT u.account_status INTO account_status
  FROM public.users u WHERE u.id = NEW.user_id;

  -- Only limited (expired/canceled) accounts are restricted.
  IF coalesce(account_status, 'trialing') IN ('trialing','active_standard','active_pro') THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO active_count
  FROM public.projects
  WHERE user_id = NEW.user_id AND status IN ('planning', 'in_progress');

  IF active_count >= 1 THEN
    RAISE EXCEPTION 'free_plan_project_limit_reached';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_task_limits()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  account_status text;
  task_count integer;
BEGIN
  SELECT u.account_status INTO account_status
  FROM public.users u WHERE u.id = NEW.user_id;

  IF coalesce(account_status, 'trialing') IN ('trialing','active_standard','active_pro') THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO task_count FROM public.tasks WHERE user_id = NEW.user_id;

  IF task_count >= 10 THEN
    RAISE EXCEPTION 'free_plan_task_limit_reached';
  END IF;

  RETURN NEW;
END;
$$;
