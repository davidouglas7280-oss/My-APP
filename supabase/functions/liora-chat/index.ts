import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEEPSEEK_KEYS = [
  Deno.env.get("DEEPSEEK_API_KEY_1"),
  Deno.env.get("DEEPSEEK_API_KEY_2"),
  Deno.env.get("DEEPSEEK_API_KEY_3"),
].filter((key) => key && key.trim().length > 0);

console.log(`Available DeepSeek keys: ${DEEPSEEK_KEYS.length}`);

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
  if (DEEPSEEK_KEYS.length === 0) {
    throw new Error("No DeepSeek API keys configured. Please add DEEPSEEK_API_KEY_1, DEEPSEEK_API_KEY_2, or DEEPSEEK_API_KEY_3 in secrets.");
  }

  if (keyIndex >= DEEPSEEK_KEYS.length) {
    throw new Error("All API keys exhausted - please verify your DeepSeek API keys are valid and have available credits.");
  }

  const apiKey = DEEPSEEK_KEYS[keyIndex];
  console.log(`Trying key ${keyIndex + 1} (length: ${apiKey?.length || 0} chars)`);

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages,
        max_tokens: 1500,
      }),
    });

    const responseText = await response.text();
    console.log(`Key ${keyIndex + 1} response status: ${response.status}`);

    if (!response.ok) {
      console.log(`Key ${keyIndex + 1} failed with status ${response.status}: ${responseText}`);
      return callDeepSeek(messages, keyIndex + 1);
    }

    const data = JSON.parse(responseText);
    return data.choices[0].message.content;
  } catch (error: any) {
    console.log(`Key ${keyIndex + 1} error: ${error.message}`);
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
