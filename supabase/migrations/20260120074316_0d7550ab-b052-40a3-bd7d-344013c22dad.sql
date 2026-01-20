-- Fix the overly permissive RLS policy - only service role should manage cache
DROP POLICY IF EXISTS "Service can manage cache" ON public.liora_cache;

-- The cache is managed by edge functions using service role key, no user-facing write policy needed