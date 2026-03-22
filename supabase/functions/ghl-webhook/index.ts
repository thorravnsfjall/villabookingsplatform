import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.57.4";
import { createHmac } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function verifyGhlSignature(body: string, signature: string, secret: string): boolean {
  if (!secret || !signature) return true;
  const hash = createHmac("sha256", secret).update(body).digest("hex");
  return hash === signature;
}

function resolveChannel(type: string): "instagram" | "whatsapp" | "sms" | "email" | "other" {
  const t = (type || "").toLowerCase();
  if (t.includes("instagram")) return "instagram";
  if (t.includes("whatsapp")) return "whatsapp";
  if (t.includes("sms") || t.includes("text")) return "sms";
  if (t.includes("email")) return "email";
  return "other";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.text();
    const signature = req.headers.get("x-ghl-signature") || "";
    const webhookSecret = Deno.env.get("GHL_WEBHOOK_SECRET") || "";

    if (webhookSecret && !verifyGhlSignature(body, signature, webhookSecret)) {
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = JSON.parse(body);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const type = payload.type || "";

    if (type === "InboundMessage" || type === "OutboundMessage") {
      const contact = payload.contact || {};
      const message = payload.message || {};
      const conversationId = payload.conversationId || payload.conversation?.id || "";
      const channel = resolveChannel(payload.channel || payload.type || "");
      const messageDirection = type === "InboundMessage" ? "user" : "assistant";

      const externalId = contact.id || contact.contactId || "";
      const displayName = contact.name || contact.firstName
        ? `${contact.firstName || ""} ${contact.lastName || ""}`.trim()
        : "";
      const phone = contact.phone || contact.phoneNumber || "";
      const username = contact.email || phone || externalId;
      const ghlMessageId = message.id || payload.messageId || "";
      const messageText = message.body || message.message || payload.messageBody || "";

      if (!externalId || !messageText) {
        return new Response(JSON.stringify({ success: true, skipped: "no contact id or message body" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: existingUser } = await supabase
        .from("instagram_users")
        .select("id, conversation_count")
        .eq("ghl_contact_id", externalId)
        .maybeSingle();

      let userId = existingUser?.id;
      const now = new Date().toISOString();

      if (!userId) {
        const { data: newUser } = await supabase
          .from("instagram_users")
          .insert({
            instagram_user_id: externalId,
            instagram_username: username,
            display_name: displayName || null,
            phone: phone || null,
            channel,
            ghl_contact_id: externalId,
            ghl_conversation_id: conversationId || null,
            first_message_date: now,
            last_message_date: now,
            conversation_count: 1,
          })
          .select("id")
          .single();
        userId = newUser?.id;
      } else {
        await supabase
          .from("instagram_users")
          .update({
            last_message_date: now,
            conversation_count: (existingUser?.conversation_count || 0) + 1,
            ghl_conversation_id: conversationId || null,
            display_name: displayName || null,
            phone: phone || null,
          })
          .eq("id", userId);
      }

      if (ghlMessageId) {
        const { data: existingMsg } = await supabase
          .from("instagram_conversations")
          .select("id")
          .eq("ghl_message_id", ghlMessageId)
          .maybeSingle();

        if (existingMsg) {
          return new Response(JSON.stringify({ success: true, skipped: "duplicate message" }), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      await supabase.from("instagram_conversations").insert({
        instagram_user_id: externalId,
        user_id: userId,
        message_type: messageDirection,
        content: messageText,
        channel,
        ghl_message_id: ghlMessageId || null,
        created_at: now,
      });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (type === "ContactCreate" || type === "ContactUpdate") {
      const contact = payload.contact || payload;
      const externalId = contact.id || contact.contactId || "";
      const displayName = contact.name || `${contact.firstName || ""} ${contact.lastName || ""}`.trim();
      const phone = contact.phone || contact.phoneNumber || "";

      if (!externalId) {
        return new Response(JSON.stringify({ success: true, skipped: "no contact id" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: existingUser } = await supabase
        .from("instagram_users")
        .select("id")
        .eq("ghl_contact_id", externalId)
        .maybeSingle();

      if (existingUser) {
        await supabase
          .from("instagram_users")
          .update({
            display_name: displayName || null,
            phone: phone || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingUser.id);
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, type: "unhandled", event: type }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("GHL webhook error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
