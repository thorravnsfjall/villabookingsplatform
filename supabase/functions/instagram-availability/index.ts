import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface AvailabilityRequest {
  startDate?: string;
  endDate?: string;
  nights?: number;
}

interface AvailableSlot {
  date: string;
  available: boolean;
  pricePerNight?: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const nights = url.searchParams.get("nights");

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: "Database configuration missing" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const query = startDate && endDate ? { startDate, endDate, nights: parseInt(nights || "0") } : null;

    const { data: bookings, error } = await supabase
      .from("bookings")
      .select("check_in_date, check_out_date, status")
      .eq("status", "confirmed");

    if (error) {
      throw error;
    }

    const { data: propertySettings } = await supabase
      .from("property_settings")
      .select("nightly_rate, cleaning_fee, currency")
      .maybeSingle();

    const bookedDates = new Set<string>();
    if (bookings) {
      bookings.forEach((booking) => {
        const start = new Date(booking.check_in_date);
        const end = new Date(booking.check_out_date);

        for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
          bookedDates.add(d.toISOString().split("T")[0]);
        }
      });
    }

    let availableSlots: AvailableSlot[] = [];

    if (query && query.startDate && query.endDate) {
      const start = new Date(query.startDate);
      const end = new Date(query.endDate);

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split("T")[0];
        availableSlots.push({
          date: dateStr,
          available: !bookedDates.has(dateStr),
          pricePerNight: propertySettings?.nightly_rate || 0,
        });
      }
    } else {
      const today = new Date();
      const threeMonthsLater = new Date(today);
      threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

      for (let d = new Date(today); d <= threeMonthsLater; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split("T")[0];
        if (!bookedDates.has(dateStr)) {
          availableSlots.push({
            date: dateStr,
            available: true,
            pricePerNight: propertySettings?.nightly_rate || 0,
          });
        }
      }
    }

    return new Response(
      JSON.stringify({
        availableSlots: availableSlots.slice(0, 30),
        currency: propertySettings?.currency || "USD",
        nightlyRate: propertySettings?.nightly_rate || 0,
        cleaningFee: propertySettings?.cleaning_fee || 0,
        totalAvailableDays: availableSlots.filter(s => s.available).length,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Cache-Control": "max-age=1800",
        },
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
