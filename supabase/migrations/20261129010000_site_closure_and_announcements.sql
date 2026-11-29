-- Global site closure state and conference announcements synced in Supabase.
-- Public visitors can read site closure status and published announcements only.
-- Active Super Admins and Admins govern closure status and manage announcements.

CREATE TABLE IF NOT EXISTS public.wm_site_closure (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  is_closed boolean NOT NULL DEFAULT false,
  closure_message text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wm_site_closure
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

INSERT INTO public.wm_site_closure (id, is_closed, closure_message)
VALUES (true, false, '')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.wm_site_closure ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read site closure status" ON public.wm_site_closure;
CREATE POLICY "Public can read site closure status"
  ON public.wm_site_closure
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert site closure status" ON public.wm_site_closure;
CREATE POLICY "Admins can insert site closure status"
  ON public.wm_site_closure
  FOR INSERT
  TO authenticated
  WITH CHECK (
    id = true
    AND EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admins can update site closure status" ON public.wm_site_closure;
CREATE POLICY "Admins can update site closure status"
  ON public.wm_site_closure
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  )
  WITH CHECK (
    id = true
    AND EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  );

CREATE TABLE IF NOT EXISTS public.wm_announcements (
  id text PRIMARY KEY,
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  summary text NOT NULL DEFAULT '',
  badge_text text NOT NULL DEFAULT 'NEW',
  image_url text,
  publish_date text NOT NULL DEFAULT to_char(now(), 'YYYY-MM-DD'),
  published boolean NOT NULL DEFAULT false,
  featured_in_banner boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wm_announcements_published_order
  ON public.wm_announcements (published, sort_order ASC, updated_at DESC);

ALTER TABLE public.wm_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published announcements" ON public.wm_announcements;
CREATE POLICY "Public can read published announcements"
  ON public.wm_announcements
  FOR SELECT
  TO anon, authenticated
  USING (published = true);

DROP POLICY IF EXISTS "Admins can read all announcements" ON public.wm_announcements;
CREATE POLICY "Admins can read all announcements"
  ON public.wm_announcements
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admins can insert announcements" ON public.wm_announcements;
CREATE POLICY "Admins can insert announcements"
  ON public.wm_announcements
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admins can update announcements" ON public.wm_announcements;
CREATE POLICY "Admins can update announcements"
  ON public.wm_announcements
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  );

DROP POLICY IF EXISTS "Admins can delete announcements" ON public.wm_announcements;
CREATE POLICY "Admins can delete announcements"
  ON public.wm_announcements
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.wm_profiles p
      WHERE p.user_id = auth.uid()
        AND p.is_active = true
        AND p.role IN ('super_admin', 'admin')
    )
  );
