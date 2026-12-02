ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS "whatsappGroups" jsonb NOT NULL DEFAULT '{}';
