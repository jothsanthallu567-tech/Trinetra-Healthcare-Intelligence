
CREATE TABLE IF NOT EXISTS public.trinetra_site_settings (
  setting_key text PRIMARY KEY,
  maintenance_enabled boolean NOT NULL DEFAULT false,
  maintenance_until timestamptz,
  maintenance_message text NOT NULL DEFAULT
    'We are performing scheduled maintenance to improve our services.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.trinetra_site_settings (setting_key)
VALUES ('global')
ON CONFLICT (setting_key) DO NOTHING;

ALTER TABLE public.trinetra_site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read TRINETRA maintenance status"
ON public.trinetra_site_settings;

CREATE POLICY "Public can read TRINETRA maintenance status"
ON public.trinetra_site_settings
FOR SELECT TO anon, authenticated
USING (setting_key = 'global');

DROP POLICY IF EXISTS "TRINETRA admins can update maintenance status"
ON public.trinetra_site_settings;

CREATE POLICY "TRINETRA admins can update maintenance status"
ON public.trinetra_site_settings
FOR UPDATE TO authenticated
USING (setting_key = 'global' AND public.is_trinetra_admin())
WITH CHECK (setting_key = 'global' AND public.is_trinetra_admin());

GRANT SELECT ON public.trinetra_site_settings TO anon, authenticated;
GRANT UPDATE ON public.trinetra_site_settings TO authenticated;
