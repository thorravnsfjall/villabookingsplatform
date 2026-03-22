import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
    );

    const url = new URL(req.url);
    const provider = url.searchParams.get("provider") || "stripe";
    const body = await req.text();
    const payload = JSON.parse(body);

    if (provider === "stripe") {
      const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
      const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

      if (webhookSecret) {
        const signature = req.headers.get("stripe-signature");
        if (!signature) {
          return new Response(JSON.stringify({ error: "Missing signature" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      const eventType = payload.type;
      const intentData = payload.data?.object;

      if (eventType === "payment_intent.succeeded" && intentData) {
        const bookingId = intentData.metadata?.booking_id;
        if (bookingId) {
          const amountPaid = intentData.amount_received / 100;
          await supabase
            .from("bookings")
            .update({
              payment_status: "paid",
              payment_method: "stripe",
              payment_intent_id: intentData.id,
              payment_provider: "stripe",
              deposit_paid: amountPaid,
              balance_remaining: 0,
              confirmed_at: new Date().toISOString(),
              deposit_paid_at: new Date().toISOString(),
            })
            .eq("id", bookingId);
        }
      }

      if (eventType === "payment_intent.payment_failed" && intentData) {
        const bookingId = intentData.metadata?.booking_id;
        if (bookingId) {
          await supabase
            .from("bookings")
            .update({ payment_status: "pending" })
            .eq("id", bookingId);
        }
      }
    }

    if (provider === "airwallex") {
      const eventName = payload.name;
      const intentData = payload.data;

      if (eventName === "payment_intent.succeeded" && intentData) {
        const bookingId = intentData.metadata?.booking_id;
        if (bookingId) {
          const amountPaid = Number(intentData.amount);
          await supabase
            .from("bookings")
            .update({
              payment_status: "paid",
              payment_method: "airwallex",
              payment_intent_id: intentData.id,
              payment_provider: "airwallex",
              deposit_paid: amountPaid,
              balance_remaining: 0,
              confirmed_at: new Date().toISOString(),
              deposit_paid_at: new Date().toISOString(),
            })
            .eq("id", bookingId);
        }
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
