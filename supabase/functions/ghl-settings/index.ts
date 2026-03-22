import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.57.4";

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
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const url = new URL(req.url);
    const villaId = url.searchParams.get("villa_id") || "00000000-0000-0000-0000-000000000001";

    if (req.method === "GET") {
      const { data, error } = await supabase
        .from("ghl_settings")
        .select("*")
        .eq("villa_id", villaId)
        .maybeSingle();

      if (error) throw error;

      return new Response(JSON.stringify({ data }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "POST" || req.method === "PUT") {
      const body = await req.json();

      const { data: existing } = await supabase
        .from("ghl_settings")
        .select("id")
        .eq("villa_id", villaId)
        .maybeSingle();

      let result;
      if (existing) {
        result = await supabase
          .from("ghl_settings")
          .update({ ...body, updated_at: new Date().toISOString() })
          .eq("villa_id", villaId)
          .select()
          .single();
      } else {
        result = await supabase
          .from("ghl_settings")
          .insert({ villa_id: villaId, ...body })
          .select()
          .single();
      }

      if (result.error) throw result.error;

      return new Response(JSON.stringify({ data: result.data }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("GHL settings error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
