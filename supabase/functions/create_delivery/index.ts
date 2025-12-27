// SwapRunn Phase 2: Create Delivery Edge Function
// Creates delivery and notifies all drivers

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user data to verify role and dealership
    const { data: userData } = await supabaseClient
      .from('users')
      .select('role, dealership_id')
      .eq('id', user.id)
      .single();

    if (!userData || userData.role === 'driver') {
      return new Response(
        JSON.stringify({ error: 'Only dealers can create deliveries' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!userData.dealership_id) {
      return new Response(
        JSON.stringify({ error: 'User not associated with a dealership' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const { pickup_address, dropoff_address, vehicle_info, notes } = await req.json();

    if (!pickup_address || !dropoff_address || !vehicle_info) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create delivery
    const { data: delivery, error: insertError } = await supabaseClient
      .from('deliveries')
      .insert({
        dealership_id: userData.dealership_id,
        created_by_user_id: user.id,
        pickup_address,
        dropoff_address,
        vehicle_info,
        notes,
        status: 'open',
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    // TODO: Notify all drivers via push notifications
    // This would:
    // 1. Fetch all driver device tokens from device_tokens table
    // 2. Send APNs/FCM notifications via external service
    // 3. Payload: "New delivery available: {vehicle_info}"

    return new Response(
      JSON.stringify({
        success: true,
        delivery,
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
