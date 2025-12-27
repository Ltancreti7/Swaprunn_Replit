import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

serve(async (req) => {
  try {
    const { dealership_id, user_id, pickup, dropoff, vehicle_info, notes } = await req.json();

    // 1. Validate User is authorized (usually checked via JWT in headers, but here we trust the specialized client/middleware)
    // In production, we'd verify the Auth header token.

    // 2. Insert Delivery
    const { data: delivery, error } = await supabase
      .from("deliveries")
      .insert({
        dealership_id,
        created_by_user_id: user_id,
        pickup_address: pickup,
        dropoff_address: dropoff,
        vehicle_info,
        notes,
        status: "open"
      })
      .select()
      .single();

    if (error) throw error;

    // 3. Trigger Notification to ALL Drivers (Pub/Sub or APNs)
    // This separates the concern: We just fetch all drivers and blast them.
    // Ideally this calls a separate 'notify_drivers' function or handles it via database triggers + webhooks.
    
    // For this example, we'll invoke the notification logic directly or queue it.
    
    const { data: drivers } = await supabase
      .from("users")
      .select("id")
      .eq("role", "driver");
      
    // (Pseudo-code for APNs dispatch)
    // await sendPushToUsers(drivers.map(d => d.id), "New Delivery Available: " + vehicle_info);

    return new Response(
      JSON.stringify({ success: true, delivery }),
      { headers: { "Content-Type": "application/json" } }
    );

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});
