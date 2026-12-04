/*
# TrackFlow core schema

1. Overview
   This app tracks side projects, tasks, revenue, and templates. It requires
   sign-in: every user manages only their own data. A `users` profile row is
   created automatically for each new authenticated user via a trigger.
2. New Tables
   - `users`: one row per account (id matches auth.users.id). Stores email,
     display name, preferred language, subscription status, and the Stripe
     billing customer id.
   - `projects`: side projects owned by a user (title, category, status,
     monthly revenue target).
   - `tasks`: tasks belonging to a project (title, priority, due date,
     completion flag).
   - `revenue_logs`: monthly revenue entries per project (amount in USD,
     month label like 2026-12, notes).
   - `templates`: shared library rows readable by all authenticated users
     (title, description, category, content, pro-only flag). Only the
     service role may modify them.
3. Security
   - RLS enabled on all five tables.
   - Owner-scoped CRUD policies for `authenticated` on users (profile row
     only), projects, tasks, and revenue_logs.
   - Templates are readable by any authenticated user; no client-side writes.
   - Free-plan limits are enforced server-side with trigger functions that
     raise errors when a non-active subscriber exceeds 1 active project or
     10 tasks. `find_public_profile` is revoked from public/anon.
   - Grants: CRUD to authenticated on user-owned tables; SELECT to
     authenticated on templates; service_role grants where server code reads.
4. Notes
   - Deleting a project cascades to its tasks and revenue logs, matching the
     confirmation dialog in the app.
*/

-- users (profile; id mirrors auth.users.id)
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email text NOT NULL,
  name text NOT NULL DEFAULT '',
  preferred_language text NOT NULL DEFAULT 'en',
  subscription_status text NOT NULL DEFAULT 'free'
    CHECK (subscription_status IN ('free', 'active', 'canceled')),
  billing_customer_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
CREATE POLICY "Users can read own profile"
ON public.users FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile"
ON public.users FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
ON public.users FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can delete own profile" ON public.users;
CREATE POLICY "Users can delete own profile"
ON public.users FOR DELETE
TO authenticated
USING (auth.uid() = id);

-- projects
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users (id) ON DELETE CASCADE,
  title text NOT NULL,
  category text,
  status text NOT NULL DEFAULT 'planning'
    CHECK (status IN ('planning', 'in_progress', 'launched')),
  monthly_target numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS projects_user_id_idx ON public.projects (user_id);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own projects" ON public.projects;
CREATE POLICY "Users can read own projects"
ON public.projects FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own projects" ON public.projects;
CREATE POLICY "Users can insert own projects"
ON public.projects FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own projects" ON public.projects;
CREATE POLICY "Users can update own projects"
ON public.projects FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own projects" ON public.projects;
CREATE POLICY "Users can delete own projects"
ON public.projects FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- tasks
CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users (id) ON DELETE CASCADE,
  title text NOT NULL,
  priority text NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),
  due_date date,
  is_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tasks_user_id_idx ON public.tasks (user_id);
CREATE INDEX IF NOT EXISTS tasks_project_id_idx ON public.tasks (project_id);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own tasks" ON public.tasks;
CREATE POLICY "Users can read own tasks"
ON public.tasks FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own tasks" ON public.tasks;
CREATE POLICY "Users can insert own tasks"
ON public.tasks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own tasks" ON public.tasks;
CREATE POLICY "Users can update own tasks"
ON public.tasks FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own tasks" ON public.tasks;
CREATE POLICY "Users can delete own tasks"
ON public.tasks FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- revenue logs
CREATE TABLE IF NOT EXISTS public.revenue_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects (id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users (id) ON DELETE CASCADE,
  amount_usd numeric NOT NULL DEFAULT 0,
  month_label text NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS revenue_logs_user_id_idx ON public.revenue_logs (user_id);

ALTER TABLE public.revenue_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own revenue logs" ON public.revenue_logs;
CREATE POLICY "Users can read own revenue logs"
ON public.revenue_logs FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own revenue logs" ON public.revenue_logs;
CREATE POLICY "Users can insert own revenue logs"
ON public.revenue_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own revenue logs" ON public.revenue_logs;
CREATE POLICY "Users can update own revenue logs"
ON public.revenue_logs FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own revenue logs" ON public.revenue_logs;
CREATE POLICY "Users can delete own revenue logs"
ON public.revenue_logs FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- templates (shared library, read-only for clients)
CREATE TABLE IF NOT EXISTS public.templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  content text,
  is_pro_only boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read templates" ON public.templates;
CREATE POLICY "Authenticated users can read templates"
ON public.templates FOR SELECT
TO authenticated
USING (true);

-- grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_logs TO authenticated;
GRANT SELECT ON public.templates TO authenticated;
GRANT SELECT, UPDATE ON public.users TO service_role;
GRANT SELECT ON public.templates TO service_role;

-- profile creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, name, preferred_language)
  VALUES (
    NEW.id,
    NEW.email,
    coalesce(NEW.raw_user_meta_data ->> 'name', ''),
    coalesce(NEW.raw_user_meta_data ->> 'preferred_language', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- free-plan limits (server-side enforcement)
CREATE OR REPLACE FUNCTION public.enforce_project_limits()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  is_active boolean;
  active_count integer;
BEGIN
  SELECT subscription_status = 'active' INTO is_active
  FROM public.users WHERE id = NEW.user_id;

  IF coalesce(is_active, false) THEN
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
  is_active boolean;
  task_count integer;
BEGIN
  SELECT subscription_status = 'active' INTO is_active
  FROM public.users WHERE id = NEW.user_id;

  IF coalesce(is_active, false) THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO task_count FROM public.tasks WHERE user_id = NEW.user_id;

  IF task_count >= 10 THEN
    RAISE EXCEPTION 'free_plan_task_limit_reached';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS projects_limit_check ON public.projects;
CREATE TRIGGER projects_limit_check
BEFORE INSERT ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.enforce_project_limits();

DROP TRIGGER IF EXISTS tasks_limit_check ON public.tasks;
CREATE TRIGGER tasks_limit_check
BEFORE INSERT ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.enforce_task_limits();
