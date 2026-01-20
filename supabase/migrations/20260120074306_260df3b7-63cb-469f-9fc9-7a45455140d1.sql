-- Create a table to cache AI responses for faster repeated queries
CREATE TABLE public.liora_cache (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  query_hash TEXT NOT NULL UNIQUE,
  query_text TEXT NOT NULL,
  response TEXT NOT NULL,
  hit_count INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_liora_cache_query_hash ON public.liora_cache(query_hash);

-- Enable RLS
ALTER TABLE public.liora_cache ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read cache (shared knowledge)
CREATE POLICY "Anyone can read cache" ON public.liora_cache FOR SELECT USING (true);

-- Allow edge function to insert/update cache (using service role)
CREATE POLICY "Service can manage cache" ON public.liora_cache FOR ALL USING (true);

-- Trigger to update updated_at
CREATE TRIGGER update_liora_cache_updated_at
BEFORE UPDATE ON public.liora_cache
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();