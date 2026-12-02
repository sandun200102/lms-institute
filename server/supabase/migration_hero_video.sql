ALTER TABLE public.slides ADD COLUMN IF NOT EXISTS video text;
ALTER TABLE public.mobile_slides ADD COLUMN IF NOT EXISTS video text;
ALTER TABLE public.mobile_slides ALTER COLUMN image DROP NOT NULL;
