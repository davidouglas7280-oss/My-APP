import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
        max_tokens: 2000,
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
    const { content, wordLimit, focusTopic, translateTo } = await req.json();

    let prompt = `Summarize the following content concisely and clearly:\n\n${content}`;
    
    if (wordLimit) {
      prompt += `\n\nKeep the summary under ${wordLimit} words.`;
    }
    if (focusTopic) {
      prompt += `\n\nFocus especially on: ${focusTopic}`;
    }
    if (translateTo) {
      prompt += `\n\nTranslate the summary into ${translateTo}.`;
    }

    const messages = [
      { role: "system", content: "You are an expert summarizer and translator. Create clear, concise summaries that capture the key points. If asked to translate, provide an accurate translation." },
      { role: "user", content: prompt },
    ];

    const summary = await callOpenAI(messages);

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
