import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function getAirwallexToken(): Promise<string> {
  const clientId = Deno.env.get("AIRWALLEX_CLIENT_ID");
  const apiKey = Deno.env.get("AIRWALLEX_API_KEY");
  const baseUrl = Deno.env.get("AIRWALLEX_BASE_URL") || "https://api.airwallex.com";

  const response = await fetch(`${baseUrl}/api/v1/authentication/login`, {
    method: "POST",
    headers: {
      "x-client-id": clientId || "",
      "x-api-key": apiKey || "",
      "Content-Type": "application/json",
    },
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Airwallex auth failed");
  return data.token;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { amount, currency, bookingId, customerEmail, customerName } = await req.json();

    if (!amount || !currency || !bookingId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: amount, currency, bookingId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const clientId = Deno.env.get("AIRWALLEX_CLIENT_ID");
    if (!clientId) {
      return new Response(
        JSON.stringify({ error: "Airwallex not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const baseUrl = Deno.env.get("AIRWALLEX_BASE_URL") || "https://api.airwallex.com";
    const token = await getAirwallexToken();

    const merchantOrderId = `booking-${bookingId}-${Date.now()}`;

    const intentResponse = await fetch(`${baseUrl}/api/v1/pa/payment_intents/create`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-idempotency-key": merchantOrderId,
      },
      body: JSON.stringify({
        amount: Number(amount),
        currency: currency.toUpperCase(),
        merchant_order_id: merchantOrderId,
        order: {
          products: [
            {
              name: "Villa Serenity Booking",
              quantity: 1,
              unit_price: Number(amount),
              desc: `Booking ID: ${bookingId}`,
            },
          ],
        },
        customer: {
          email: customerEmail || "",
          first_name: customerName?.split(" ")[0] || "",
          last_name: customerName?.split(" ").slice(1).join(" ") || "",
        },
        metadata: {
          booking_id: bookingId,
        },
      }),
    });

    const intent = await intentResponse.json();

    if (!intentResponse.ok) {
      return new Response(
        JSON.stringify({ error: intent.message || "Airwallex error" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
