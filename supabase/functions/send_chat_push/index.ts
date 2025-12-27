// SwapRunn Phase 2: Send Chat Push Notification Edge Function
// ALL push notifications originate from Edge Functions (not client)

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

    // Parse request
    const { message_id } = await req.json();

    if (!message_id) {
      return new Response(
        JSON.stringify({ error: 'message_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch message with delivery details
    const { data: message } = await supabaseClient
      .from('messages')
      .select('*, deliveries(*)')
      .eq('id', message_id)
      .single();

    if (!message) {
      return new Response(
        JSON.stringify({ error: 'Message not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const delivery = message.deliveries;
    const senderId = message.sender_id;

    // Determine recipient:
    // If sender is driver -> notify dealer (created_by_user_id)
    // If sender is dealer -> notify driver (claimed_by_driver_id)
    let recipientId = null;
    if (senderId === delivery.claimed_by_driver_id) {
      recipientId = delivery.created_by_user_id;
    } else {
      recipientId = delivery.claimed_by_driver_id;
    }

    if (!recipientId) {
      return new Response(
        JSON.stringify({ error: 'No recipient found' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get recipient's device tokens
    const { data: tokens } = await supabaseClient
      .from('device_tokens')
      .select('token, platform')
      .eq('user_id', recipientId);

    if (!tokens || tokens.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No device tokens found for recipient' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // TODO: Send actual push notifications
    // For iOS (APNs):
    // - Use node-apn or HTTP/2 API
    // - Payload: { alert: `New Message: ${message.content}`, sound: 'default' }
    // - Certificate management via Deno.env
    //
    // For Android (FCM):
    // - Use Firebase Admin SDK
    // - Similar payload structure

    console.log('Would send push to:', recipientId, 'tokens:', tokens);

    return new Response(
      JSON.stringify({
        success: true,
        sent_to: recipientId,
        token_count: tokens.length,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
