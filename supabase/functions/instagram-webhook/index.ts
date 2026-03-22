import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.57.4";
import { createHmac } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function verifyWhatsAppSignature(body: string, signature: string, token: string): boolean {
  const hash = createHmac("sha256", token).update(body).digest("hex");
  return hash === signature;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method === "GET") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const challenge = url.searchParams.get("hub.challenge");
    const token = url.searchParams.get("hub.verify_token");

    const verifyToken = Deno.env.get("INSTAGRAM_VERIFY_TOKEN");

    if (mode === "subscribe" && token === verifyToken) {
      return new Response(challenge, {
        status: 200,
        headers: corsHeaders,
      });
    }

    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (req.method === "POST") {
    try {
      const body = await req.text();
      const signature = req.headers.get("x-hub-signature-256") || "";
      const token = Deno.env.get("INSTAGRAM_APP_SECRET") || "";

      if (!verifyWhatsAppSignature(body, signature.replace("sha256=", ""), token)) {
        return new Response(JSON.stringify({ error: "Invalid signature" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const data = JSON.parse(body);
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

      if (!supabaseUrl || !supabaseServiceKey) {
        return new Response(
          JSON.stringify({ error: "Database configuration missing" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      if (data.entry && data.entry[0]?.changes) {
        for (const change of data.entry[0].changes) {
          if (change.field === "messages" && change.value?.messages) {
            for (const message of change.value.messages) {
              if (message.type === "text") {
                const senderId = message.from;
                const messageText = message.text.body;
                const timestamp = new Date(parseInt(message.timestamp) * 1000);

                let instagramUser = await supabase
                  .from("instagram_users")
                  .select("id")
                  .eq("instagram_user_id", senderId)
                  .maybeSingle();

                let userId = instagramUser.data?.id;

                if (!userId) {
                  const { data: newUser } = await supabase
                    .from("instagram_users")
                    .insert({
                      instagram_user_id: senderId,
                      instagram_username: senderId,
                      first_message_date: timestamp,
                      last_message_date: timestamp,
                    })
                    .select("id")
                    .single();

                  userId = newUser?.id;
                } else {
                  await supabase
                    .from("instagram_users")
                    .update({
                      last_message_date: timestamp,
                      conversation_count: instagramUser.data ? instagramUser.data.conversation_count + 1 : 1,
                    })
                    .eq("id", userId);
                }

                await supabase.from("instagram_conversations").insert({
                  instagram_user_id: senderId,
                  user_id: userId,
                  message_type: "user",
                  content: messageText,
                  created_at: timestamp,
                });

                const availabilityUrl = `${supabaseUrl}/functions/v1/instagram-chatbot-response`;
                const response = await fetch(availabilityUrl, {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${supabaseServiceKey}`,
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    senderId,
                    userId,
                    messageText,
                  }),
                });

                if (!response.ok) {
                  console.error("Error getting chatbot response:", response.statusText);
                }
              }
            }
          }
        }
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Error:", err);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  }

  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
