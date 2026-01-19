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
        max_tokens: 2000,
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
    const { content, wordLimit, focusTopic } = await req.json();

    let prompt = `Summarize the following content concisely and clearly:\n\n${content}`;
    
    if (wordLimit) {
      prompt += `\n\nKeep the summary under ${wordLimit} words.`;
    }
    if (focusTopic) {
      prompt += `\n\nFocus especially on: ${focusTopic}`;
    }

    const messages = [
      { role: "system", content: "You are an expert summarizer. Create clear, concise summaries that capture the key points." },
      { role: "user", content: prompt },
    ];

    const summary = await callDeepSeek(messages);

    return new Response(JSON.stringify({ summary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Summarize error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
