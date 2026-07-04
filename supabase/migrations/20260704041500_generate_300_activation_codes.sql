-- Generate 300 pre-created activation codes
-- This migration creates 300 activation codes for the admin panel
-- All codes will be active and unused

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
SELECT 
  code_generator.id,
  code_generator.code,
  true,
  0,
  0,
  code_generator.created_at
FROM code_generator
ON CONFLICT (code) DO NOTHING;
