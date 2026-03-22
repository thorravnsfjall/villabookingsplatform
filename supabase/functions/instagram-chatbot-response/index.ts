import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function detectIntent(message: string): Promise<string> {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("available") ||
    lowerMessage.includes("date") ||
    lowerMessage.includes("when") ||
    lowerMessage.includes("check in") ||
    lowerMessage.includes("check-in") ||
    lowerMessage.includes("booking")
  ) {
    return "availability_check";
  }

  if (
    lowerMessage.includes("amenities") ||
    lowerMessage.includes("pool") ||
    lowerMessage.includes("wifi") ||
    lowerMessage.includes("kitchen") ||
    lowerMessage.includes("bedroom") ||
    lowerMessage.includes("facility")
  ) {
    return "amenities_question";
  }

  if (
    lowerMessage.includes("price") ||
    lowerMessage.includes("cost") ||
    lowerMessage.includes("rate") ||
    lowerMessage.includes("how much")
  ) {
    return "pricing_question";
  }

  if (
    lowerMessage.includes("book") ||
    lowerMessage.includes("reserve") ||
    lowerMessage.includes("want to stay")
  ) {
    return "booking_request";
  }

  if (lowerMessage.match(/^(hi|hello|hey|greetings)/i)) {
    return "greeting";
  }

  return "other";
}

async function getAvailability(): Promise<string> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseServiceKey) {
    return "Unable to fetch availability";
  }

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/instagram-availability`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${supabaseServiceKey}`,
      },
    });

    if (!response.ok) {
      return "Unable to fetch availability";
    }

    const data = await response.json();
    const nextAvailable = data.availableSlots?.slice(0, 5) || [];
    const dates = nextAvailable.map((slot: { date: string; available: boolean }) => slot.date).join(", ");

    return `Available dates in the next 3 months: ${dates}. Nightly rate: ${data.currency} ${data.nightlyRate}`;
  } catch {
    return "Unable to fetch availability at the moment";
  }
}

async function generateResponse(userMessage: string, intent: string, conversationHistory: string[]): Promise<string> {
  const claudeApiKey = Deno.env.get("CLAUDE_API_KEY");

  if (!claudeApiKey) {
    return "I appreciate your interest! To check availability and proceed with booking, please visit our website or contact us directly.";
  }

  let availability = "";
  if (intent === "availability_check" || intent === "booking_request") {
    availability = await getAvailability();
  }

  const systemPrompt = `You are a friendly and helpful assistant for a luxury villa rental business. You respond to inquiries about bookings, availability, amenities, and pricing. Keep responses concise (under 280 characters to fit Instagram messages). Be warm, professional, and always encourage users to book.

${availability ? `Current Availability: ${availability}` : ""}

Important: If a user wants to book, provide them with a direct booking link or ask them to mention specific dates so you can help them reserve.`;

  const messages = [
    {
      role: "user",
      content: userMessage,
    },
  ];

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": claudeApiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 500,
        system: systemPrompt,
        messages,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Claude API error:", errorData);
      return "Thanks for your message! I'm having trouble processing that right now. Please try again in a moment.";
    }

    const result = await response.json();
    const assistantMessage = result.content[0]?.text || "I'm not sure how to respond to that. Could you provide more details?";

    return assistantMessage;
  } catch (err) {
    console.error("Error generating response:", err);
    return "Thanks for reaching out! I'm temporarily unavailable. Please contact us directly or visit our website.";
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { senderId, userId, messageText } = await req.json();

    if (!senderId || !messageText) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: "Database configuration missing" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const intent = await detectIntent(messageText);

    const { data: history } = await supabase
      .from("instagram_conversations")
      .select("content, message_type")
      .eq("instagram_user_id", senderId)
      .order("created_at", { ascending: false })
      .limit(5);

    const conversationHistory = (history || []).map((msg) => `${msg.message_type}: ${msg.content}`);

    const responseText = await generateResponse(messageText, intent, conversationHistory);

    await supabase.from("instagram_conversations").insert({
      instagram_user_id: senderId,
      user_id: userId,
      message_type: "assistant",
      content: responseText,
      intent,
      has_dates_referenced: intent === "availability_check" || intent === "booking_request",
    });

    const instagramAccessToken = Deno.env.get("INSTAGRAM_ACCESS_TOKEN");
    const phoneNumberId = Deno.env.get("INSTAGRAM_PHONE_NUMBER_ID");

    if (instagramAccessToken && phoneNumberId) {
      await fetch(`https://graph.instagram.com/v18.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${instagramAccessToken}`,
        },
        body: JSON.stringify({
          messaging_product: "instagram",
          recipient_type: "individual",
          to: senderId,
          message: {
            text: responseText,
          },
        }),
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        response: responseText,
        intent,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
