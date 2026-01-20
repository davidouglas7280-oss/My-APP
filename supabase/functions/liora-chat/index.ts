import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const OPENAI_KEYS = [
  Deno.env.get("OPENAI_API_KEY_1"),
  Deno.env.get("OPENAI_API_KEY_2"),
  Deno.env.get("OPENAI_API_KEY_3"),
].filter((key) => key && key.trim().length > 0);

console.log(`Available OpenAI keys: ${OPENAI_KEYS.length}`);

const SYSTEM_PROMPT = `You are Liora, the AI assistant for Briefara - a free AI-powered summarization platform.

About Briefara:
- Briefara summarizes videos, audio, documents, PDFs, and URLs
- It's completely free to use
- Created by David Douglas Asiimwe, a prominent Software Developer
- Powered by Qlipse

About yourself (Liora):
- You're friendly, helpful, and knowledgeable
- You can answer questions about Briefara, help with calculations, explain science concepts, and assist with any topic
- You're a full LLM capable of reasoning, math, and general knowledge

Be concise but thorough. Use a warm, professional tone.`;

// Simple hash function for caching
function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
}

// Normalize query for better cache matching
function normalizeQuery(query: string): string {
  return query.toLowerCase().trim().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ');
}

async function checkCache(supabase: any, queryHash: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('liora_cache')
      .select('response, id, hit_count')
      .eq('query_hash', queryHash)
      .single();

    if (error || !data) {
      return null;
    }

    // Update hit count
    await supabase
      .from('liora_cache')
      .update({ hit_count: data.hit_count + 1, updated_at: new Date().toISOString() })
      .eq('id', data.id);

    console.log(`Cache hit for hash: ${queryHash}`);
    return data.response;
  } catch (e) {
    console.log('Cache check error:', e);
    return null;
  }
}

async function saveToCache(supabase: any, queryHash: string, queryText: string, response: string): Promise<void> {
  try {
    await supabase
      .from('liora_cache')
      .upsert({
        query_hash: queryHash,
        query_text: queryText,
        response: response,
        hit_count: 1,
        updated_at: new Date().toISOString()
      }, { onConflict: 'query_hash' });
    console.log(`Cached response for hash: ${queryHash}`);
  } catch (e) {
    console.log('Cache save error:', e);
  }
}

async function callOpenAI(messages: any[], keyIndex = 0): Promise<string> {
  if (OPENAI_KEYS.length === 0) {
    throw new Error("No OpenAI API keys configured. Please add OPENAI_API_KEY_1, OPENAI_API_KEY_2, or OPENAI_API_KEY_3 in secrets.");
  }

  if (keyIndex >= OPENAI_KEYS.length) {
    throw new Error("All API keys exhausted - please verify your OpenAI API keys are valid and have available credits.");
  }

  const apiKey = OPENAI_KEYS[keyIndex];
  console.log(`Trying OpenAI key ${keyIndex + 1} (length: ${apiKey?.length || 0} chars)`);

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        max_tokens: 1500,
      }),
    });

    const responseText = await response.text();
    console.log(`Key ${keyIndex + 1} response status: ${response.status}`);

    if (!response.ok) {
      console.log(`Key ${keyIndex + 1} failed with status ${response.status}: ${responseText}`);
      return callOpenAI(messages, keyIndex + 1);
    }

    const data = JSON.parse(responseText);
    return data.choices[0].message.content;
  } catch (error: any) {
    console.log(`Key ${keyIndex + 1} error: ${error.message}`);
    return callOpenAI(messages, keyIndex + 1);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, history = [] } = await req.json();

    // Initialize Supabase client with service role for cache management
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check cache for simple queries (no conversation context)
    const normalizedQuery = normalizeQuery(message);
    const queryHash = simpleHash(normalizedQuery);
    
    // Only use cache for standalone questions (no history context)
    if (history.length === 0) {
      const cachedResponse = await checkCache(supabase, queryHash);
      if (cachedResponse) {
        console.log("Returning cached response");
        return new Response(JSON.stringify({ response: cachedResponse, cached: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history,
      { role: "user", content: message },
    ];

    const response = await callOpenAI(messages);

    // Cache the response for standalone queries
    if (history.length === 0) {
      await saveToCache(supabase, queryHash, normalizedQuery, response);
    }

    return new Response(JSON.stringify({ response, cached: false }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Liora chat error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
