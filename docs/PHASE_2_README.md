# Phase 2: Backend Logic & Edge Functions

This folder contains the source code for the critical Edge Functions required for SwapRunn.
These functions serve as the "Sole Authority" for critical actions as requested.

## Functions

### 1. `claim_delivery.ts`
- **Purpose**: Handles the driver's request to claim a job.
- **Security**: Uses the Service Role key to bypass standard RLS for the atomic update check.
- **Atomicity**: Performs an update with `.eq('status', 'open')`. If the row was already claimed by another driver milliseconds ago, this update will fail (return 0 rows or error), preventing double-booking.

### 2. `create_delivery.ts`
- **Purpose**: validated entry point for creating new deliveries.
- **Logic**: Inserts the delivery record and triggers the notification workflow to available drivers.

### 3. `send_chat_push.ts`
- **Purpose**: Securely sends push notifications for new chat messages.
- **Privacy**: Ensures only the relevant participant (Driver or Dealer) receives the alert.
- **Infrastructure**: Designed to run on Supabase Edge Runtime (Deno).

## Deployment

Deploy these using the Supabase CLI:

```bash
supabase functions deploy claim_delivery
supabase functions deploy create_delivery
supabase functions deploy send_chat_push
```

## Secrets

Ensure the following secrets are set in your Supabase project:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APNS_KEY_ID`
- `APNS_TEAM_ID`
- `APNS_AUTH_KEY`
