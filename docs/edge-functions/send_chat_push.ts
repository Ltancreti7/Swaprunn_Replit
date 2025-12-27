import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Mock APNs Provider setup (e.g. node-apn or a service wrapper)
// import apn from "apn"; 

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req) => {
  const { message_id } = await req.json();

  // 1. Fetch Message & Delivery Details
  const { data: message } = await supabase
    .from("messages")
    .select("*, delivery:deliveries(*)")
    .eq("id", message_id)
    .single();

  if (!message) return new Response("Message not found", { status: 404 });

  const delivery = message.delivery;
  const senderId = message.sender_id;

  // 2. Determine Recipient
  // If sender is Driver -> Notify Dealer Admin (created_by_user_id)
  // If sender is Dealer -> Notify Driver (claimed_by_driver_id)
  
  let recipientId = null;
  if (senderId === delivery.claimed_by_driver_id) {
    recipientId = delivery.created_by_user_id;
  } else {
    recipientId = delivery.claimed_by_driver_id;
  }

  if (!recipientId) return new Response("No recipient found", { status: 200 });

  // 3. Get Recipient Device Tokens
  const { data: tokens } = await supabase
    .from("device_tokens")
    .select("token, platform")
    .eq("user_id", recipientId);

  // 4. Send Push (APNs)
  // Note: Critical to use Edge Functions for this so we don't expose APNs keys to client.
  
  // await sendAPN(tokens, { alert: `New Message: ${message.content}`, sound: 'default' });

  return new Response(JSON.stringify({ success: true, sent_to: recipientId }), {
    headers: { "Content-Type": "application/json" },
  });
});
