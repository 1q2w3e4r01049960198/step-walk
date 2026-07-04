CREATE TABLE public.activation_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  note text,
  active boolean NOT NULL DEFAULT true,
  max_uses integer NOT NULL DEFAULT 0,
  use_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.activation_codes TO service_role;
ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;

WITH code_generator AS (
  SELECT 
    gen_random_uuid() as id,
    (
      SELECT string_agg(
        CASE WHEN (random() * 31)::int < 24 
          THEN chr(65 + (random() * 22)::int) 
          ELSE chr(48 + (random() * 9)::int) 
        END, ''
      )
      FROM generate_series(1, 8)
    ) as code,
    now() as created_at
  FROM generate_series(1, 300)
)
INSERT INTO public.activation_codes (id, code, active, max_uses, use_count, created_at)
SELECT id, code, true, 0, 0, created_at FROM code_generator
ON CONFLICT (code) DO NOTHING;