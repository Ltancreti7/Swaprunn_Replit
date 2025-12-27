import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const { delivery_id, driver_id } = await req.json();

    if (!delivery_id || !driver_id) {
      throw new Error("Missing delivery_id or driver_id");
    }

    // ATOMIC CLAIM LOGIC
    // We update the row ONLY if status is still 'open'.
    // This prevents race conditions where two drivers claim simultaneously.
    
    const { data, error } = await supabase
      .from("deliveries")
      .update({
        status: "claimed",
        claimed_by_driver_id: driver_id,
        claimed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", delivery_id)
      .eq("status", "open") // CRITICAL: The atomic guard
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      // If no data returned, it means the row wasn't found OR status was not 'open'
      return new Response(
        JSON.stringify({
          success: false,
          message: "Delivery already claimed or unavailable.",
        }),
        { headers: { "Content-Type": "application/json" }, status: 409 } // Conflict
      );
    }

    // Notify the Dealership that the job was claimed
    // (Implementation of notify_dealership would go here)
    
    return new Response(
      JSON.stringify({ success: true, delivery: data }),
      { headers: { "Content-Type": "application/json" }, status: 200 }
    );

  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { headers: { "Content-Type": "application/json" }, status: 400 }
    );
  }
});
