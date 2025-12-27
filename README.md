# SwapRunn - Supabase Edition

A production-ready, iOS-first automotive logistics platform built with React, TypeScript, and Supabase. Features strict Row Level Security (RLS), atomic job claiming, real-time chat, and Edge Functions for all critical operations.

## 🎯 Overview

SwapRunn connects automotive dealerships with professional drivers for vehicle transfers. Built with security-first architecture using Supabase's RLS policies, Edge Functions, and Realtime subscriptions.

### Key Features

- **Supabase Authentication**: Email/password auth with JWT tokens
- **Strict RLS Policies**: Database-level security for all tables
- **Atomic Job Claiming**: Race-condition-free delivery claims via Edge Functions
- **Real-Time Updates**: Supabase Realtime for delivery status and chat messages
- **Edge Functions**: All critical operations (create, claim, notifications) server-side only
- **Dark Automotive Theme**: Professional black/red aesthetic
- **iOS Ready**: Capacitor configuration for App Store deployment

## 📋 Phase-Based Architecture

### ✅ Phase 1: Database & Security

**Tables**:
- `dealerships` - Dealership organizations
- `users` - Extends Supabase auth.users with role and dealership
- `deliveries` - Vehicle transfer jobs with status enum
- `messages` - 1:1 chat between dealer and driver
- `device_tokens` - Push notification tokens

**RLS Policies**:
- Single dealership membership enforcement
- Dealership isolation (dealers see only their deliveries)
- Drivers see open marketplace + claimed jobs
- Chat unlocked only after delivery claimed
- Never trust client-provided role/dealership IDs

**Migration**: `supabase/migrations/20241227000001_initial_schema.sql`

### ✅ Phase 2: Edge Functions

**Functions** (in `supabase/functions/`):

1. **create_delivery**: Dealer creates job, notifies all drivers
2. **claim_delivery**: **ATOMIC** claim via `WHERE status='open'`
3. **send_chat_push**: APNs notifications (server-side only)

All push notifications originate from Edge Functions.

### ✅ Phase 3: Frontend with Realtime

**Screens**:
- Login/Signup (Supabase Auth)
- Dealer Dashboard (view all deliveries)
- Create Delivery (calls Edge Function)
- Driver Job Feed (marketplace)
- Active Job + Chat (Realtime subscriptions)

**Realtime Subscriptions**:
- Delivery status changes
- New chat messages
- Automatic UI updates

### ✅ Phase 4: iOS & App Store

- Capacitor config with bundle ID
- Push notification permissions
- TestFlight-ready setup
- App Store hardening checklist

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Supabase account (free tier works)
- Supabase CLI (for migrations and Edge Functions)

### 1. Install Dependencies

```bash
npm install
```

### 2. Set up Supabase Project

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref YOUR_PROJECT_REF

# Push database schema and RLS policies
supabase db push

# Deploy Edge Functions
supabase functions deploy claim_delivery
supabase functions deploy create_delivery
supabase functions deploy send_chat_push
```

### 3. Configure Environment

The following environment variables are already set in Replit:

```env
VITE_SUPABASE_URL=https://gixzlhwwbspfoatdhqck.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

For local development, create `.env`:

```env
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

### 4. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5000`

## 📖 Usage Guide

### Creating an Account

1. Click "Need an account? Sign up"
2. Choose your role:
   - **Dealer/Salesperson**: Can create deliveries
   - **Dealer Admin**: Full dealership access
   - **Independent Driver**: Can claim jobs
3. Select dealership (for dealer roles)
4. Complete sign up

**Test Accounts**:
```
Dealer: dealer@swaprunn.com / password123
Driver: driver@swaprunn.com / password123
```

### Dealer Workflow

1. **Sign In** → Navigate to Dashboard
2. **Create Delivery**: Click "New Delivery"
   - Enter vehicle info (e.g., "2024 Porsche 911 GT3")
   - Set pickup/dropoff addresses
   - Add special notes
3. **Track Status**: See delivery progress in dashboard
4. **Chat**: Message driver after job is claimed

### Driver Workflow

1. **Sign In** → View Job Feed
2. **Browse Jobs**: See all available deliveries
3. **Claim Job**: Click "Claim Job" (first driver wins)
4. **Complete**: Navigate to "My Jobs"
   - View pickup/dropoff details
   - Chat with dealer
   - Mark complete when done

## 🏗️ Architecture

### Tech Stack

**Frontend**:
- React 19 + TypeScript
- Vite (build tool)
- Wouter (routing)
- TanStack Query (server state)
- Zustand (client state)
- Tailwind CSS v4
- Radix UI components

**Backend (Supabase)**:
- PostgreSQL with RLS
- Supabase Auth (JWT)
- Edge Functions (Deno)
- Realtime (WebSockets)

### Security Model

#### Database-Level (RLS)

```sql
-- Example: Drivers can only see open jobs + their claimed jobs
CREATE POLICY "Drivers view marketplace"
ON deliveries FOR SELECT
USING (
  is_driver() AND (
    status = 'open' OR 
    claimed_by_driver_id = auth.uid()
  )
);
```

#### Edge Function Authority

```typescript
// Atomic claim - prevents race conditions
const { data } = await supabase
  .from('deliveries')
  .update({ status: 'claimed', claimed_by_driver_id: user.id })
  .eq('id', delivery_id)
  .eq('status', 'open') // CRITICAL: Only update if still open
  .single();
```

## 🔐 RLS Policy Reference

| Table | Policy | Description |
|-------|--------|-------------|
| `dealerships` | View own dealership | Users see only their dealership |
| `users` | View colleagues | See users in same dealership |
| `deliveries` | Dealer view own | Dealers see their dealership's jobs |
| `deliveries` | Driver marketplace | Drivers see open + claimed jobs |
| `messages` | Participants only | Only dealer + driver can see chat |
| `device_tokens` | Own tokens only | Users manage their own devices |

## 📡 API (Edge Functions)

### Create Delivery

```typescript
const { data, error } = await supabase.functions.invoke('create_delivery', {
  body: {
    pickup_address: "123 Main St",
    dropoff_address: "456 Oak Ave",
    vehicle_info: "2024 BMW X5",
    notes: "Gate code: 1234"
  }
});
```

### Claim Delivery (Atomic)

```typescript
const { data, error } = await supabase.functions.invoke('claim_delivery', {
  body: { delivery_id: "uuid" }
});
```

Response:
- `success: true` → Claim successful
- `success: false, error: "Delivery already claimed"` → Too late

### Send Chat Push

```typescript
const { data, error } = await supabase.functions.invoke('send_chat_push', {
  body: { message_id: "uuid" }
});
```

## 🔄 Realtime Subscriptions

### Listen for Delivery Updates

```typescript
const channel = supabase
  .channel(`delivery:${deliveryId}`)
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'deliveries',
    filter: `id=eq.${deliveryId}`
  }, (payload) => {
    console.log('Delivery updated:', payload.new);
  })
  .subscribe();
```

### Listen for New Messages

```typescript
const channel = supabase
  .channel(`messages:${deliveryId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'messages',
    filter: `delivery_id=eq.${deliveryId}`
  }, (payload) => {
    console.log('New message:', payload.new);
  })
  .subscribe();
```

## 📱 iOS Deployment

### 1. Install Capacitor

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap init
npx cap add ios
```

### 2. Configure iOS

Edit `capacitor.config.ts`:

```typescript
const config: CapacitorConfig = {
  appId: 'com.swaprunn.app',
  appName: 'SwapRunn',
  webDir: 'dist',
  server: {
    url: 'https://gixzlhwwbspfoatdhqck.supabase.co',
    cleartext: true
  }
};
```

### 3. Build and Sync

```bash
npm run build
npx cap sync ios
npx cap open ios
```

### 4. Xcode Setup

1. Open `ios/App/App.xcworkspace`
2. Set Bundle ID: `com.swaprunn.app`
3. Enable Capabilities:
   - Push Notifications
   - Background Modes → Remote notifications
4. Add `Info.plist` entries:
   - Location When In Use: "SwapRunn verifies pickup and dropoff locations"
   - Camera: "SwapRunn scans VIN barcodes"

### 5. TestFlight

1. Archive build (Product → Archive)
2. Upload to App Store Connect
3. Add internal testers
4. Provide demo credentials in review notes

## 🧪 Phase-Gated Validation

### Phase 1: Database & Security

**Validation Steps**:

```sql
-- 1. Verify tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public';

-- 2. Check RLS is enabled
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public';

-- 3. Test dealership isolation
-- As dealer user A, try to see dealer B's deliveries (should fail)

-- 4. Test atomic claim
-- Have 2 drivers claim same delivery simultaneously (one should fail)
```

✅ **Pass Criteria**: All tables present, RLS enabled, policies enforce isolation

### Phase 2: Edge Functions

**Validation Steps**:

```bash
# 1. Deploy functions
supabase functions deploy claim_delivery
supabase functions deploy create_delivery

# 2. Test create_delivery
curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/create_delivery \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"pickup_address":"Test", "dropoff_address":"Test", "vehicle_info":"Test Car"}'

# 3. Test atomic claim (race condition)
# Run 2 simultaneous claims - only one should succeed
```

✅ **Pass Criteria**: Edge Functions deploy, atomic claim prevents double-booking

### Phase 3: Frontend & Realtime

**Validation Steps**:

1. **Auth**: Sign up, sign in, sign out
2. **Dealer Flow**:
   - Create delivery
   - See in dashboard
   - Receive message from driver (after claim)
3. **Driver Flow**:
   - See open jobs
   - Claim job
   - Chat unlocks
   - Complete delivery
4. **Realtime**: Open 2 browsers, verify live updates

✅ **Pass Criteria**: All workflows functional, Realtime updates work, chat locked until claim

### Phase 4: iOS

**Validation Steps**:

1. Build compiles in Xcode
2. App runs on simulator
3. Push permission requested (not on launch)
4. Camera/location permissions described
5. No crashes or warnings

✅ **Pass Criteria**: TestFlight build accepted, passes App Review guidelines

## 🚧 Known Limitations

1. **Push Notifications**: APNs integration requires:
   - Apple Developer account ($99/year)
   - APNs certificates
   - Device tokens stored in `device_tokens` table
   - Edge Function integration

2. **Geolocation**: Navigation buttons are placeholders
   - Future: Google Maps API integration
   - Route optimization for drivers

3. **Image Upload**: Vehicle photos not implemented
   - Future: Supabase Storage for VIN scans, condition photos

4. **Multi-Tenancy**: Currently single region
   - Future: Multi-region Supabase deployment

## 🤝 Contributing

### Extending the Platform

**Add Photo Upload**:
```typescript
// 1. Create Supabase bucket
supabase storage create-bucket delivery-photos

// 2. Upload in frontend
const { data, error } = await supabase.storage
  .from('delivery-photos')
  .upload(`${deliveryId}/photo.jpg`, file);
```

**Add Route Optimization**:
```typescript
// Use Google Maps Directions API
const route = await fetch(
  `https://maps.googleapis.com/maps/api/directions/json?...`
);
```

**Add Driver Ratings**:
```sql
CREATE TABLE ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id UUID REFERENCES deliveries(id),
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT
);
```

## 📄 License

MIT

## 💡 Best Practices Implemented

✅ Never trust client-provided role or dealership IDs  
✅ All critical actions via Edge Functions  
✅ Atomic operations for race-condition prevention  
✅ Real-time updates without polling  
✅ Database-level security (RLS)  
✅ JWT-based authentication  
✅ Type-safe API calls  
✅ Mobile-first responsive design  

---

**Built with Supabase** | **Ready for App Store** | **Production-Grade Security**
