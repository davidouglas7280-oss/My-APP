import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEEPSEEK_KEYS = [
  Deno.env.get("DEEPSEEK_API_KEY_1"),
  Deno.env.get("DEEPSEEK_API_KEY_2"),
  Deno.env.get("DEEPSEEK_API_KEY_3"),
].filter(Boolean);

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

async function callDeepSeek(messages: any[], keyIndex = 0): Promise<string> {
  if (keyIndex >= DEEPSEEK_KEYS.length) {
    throw new Error("All API keys exhausted");
  }

  try {
    const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${DEEPSEEK_KEYS[keyIndex]}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      console.log(`Key ${keyIndex + 1} failed, trying next...`);
      return callDeepSeek(messages, keyIndex + 1);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.log(`Key ${keyIndex + 1} error, trying next...`);
    return callDeepSeek(messages, keyIndex + 1);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, history = [] } = await req.json();

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history,
      { role: "user", content: message },
    ];

    const response = await callDeepSeek(messages);

    return new Response(JSON.stringify({ response }), {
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
