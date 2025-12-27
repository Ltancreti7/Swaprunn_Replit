# SwapRunn - Automotive Logistics Platform

## Overview

SwapRunn is an iOS-first automotive logistics platform that connects car dealerships with professional drivers for vehicle transfers. **The application now uses Supabase as the sole backend**, featuring strict Row Level Security (RLS), atomic job claiming, real-time chat, and Edge Functions for critical operations.

The platform supports two user roles:
- **Dealers/Salespeople**: Create vehicle delivery jobs and manage their dealership's logistics
- **Drivers**: Browse available jobs, claim deliveries, and communicate with dealers

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (Dec 27, 2024)

### ✅ Complete Supabase Migration

**Backend Replaced**:
- Removed Express.js server entirely
- All authentication now via Supabase Auth (email/password)
- Database operations via Supabase client with RLS enforcement
- Real-time updates via Supabase Realtime subscriptions
- Critical operations (create, claim, notifications) via Supabase Edge Functions only

**Migration Files Created**:
- `supabase/migrations/20241227000001_initial_schema.sql` - Complete schema with RLS policies
- `supabase/functions/claim_delivery/index.ts` - Atomic delivery claiming
- `supabase/functions/create_delivery/index.ts` - Dealer job creation with notifications
- `supabase/functions/send_chat_push/index.ts` - Server-side push notifications

**Frontend Refactored**:
- `client/src/lib/supabase.ts` - Supabase client initialization
- `client/src/lib/api.ts` - API wrapper using Supabase client
- `client/src/pages/auth.tsx` - Supabase Auth integration
- `client/src/pages/driver/active-job.tsx` - Realtime subscriptions for messages and delivery status
- `client/src/components/layout.tsx` - Auth state management

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight router)
- **State Management**: Zustand for global state, TanStack Query for server state
- **UI Components**: shadcn/ui with Radix primitives, styled with Tailwind CSS v4
- **Build Tool**: Vite with custom plugins for Replit integration
- **Mobile**: Capacitor configured for iOS App Store deployment

### Backend Architecture (100% Supabase)
- **Database**: PostgreSQL with Row Level Security (RLS)
- **Authentication**: Supabase Auth with JWT tokens
- **Realtime**: WebSocket subscriptions for live updates
- **Edge Functions**: Deno-based serverless functions for critical operations
- **No Express Server**: Static build served by Vite only

### Database Design
Tables defined in `supabase/migrations/20241227000001_initial_schema.sql`:
- `dealerships`: Organization entities
- `users`: Extended user profiles with roles (salesperson, driver, dealer_admin)
- `deliveries`: Vehicle transfer jobs with status enum (open, claimed, in_progress, completed, cancelled)
- `messages`: 1:1 chat between dealer and driver per delivery
- `device_tokens`: Push notification tokens for APNs

### Critical Operations (Edge Functions)
Located in `supabase/functions/`:
1. **claim_delivery**: Atomic job claiming with `WHERE status='open'` guard to prevent race conditions
2. **create_delivery**: Validates dealer role, creates job, triggers driver notifications
3. **send_chat_push**: Server-side APNs notifications (keys never exposed to client)

### Security Model
- Row Level Security (RLS) enforced at database level
- Single dealership membership per user
- Dealers see only their dealership's deliveries
- Drivers see open marketplace plus their claimed jobs
- Chat unlocked only after delivery is claimed
- Client-provided role/dealership IDs never trusted

### Design Theme
Dark automotive aesthetic with black/red color palette, using Rajdhani for display text and Inter for UI elements.

## External Dependencies

### Backend Services
- **Supabase**: Authentication, PostgreSQL database, Realtime subscriptions, Edge Functions (replaces all Express functionality)

### Frontend Libraries
- **@supabase/supabase-js**: Supabase client SDK
- **@tanstack/react-query**: Server state management
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling

### Mobile/Native
- **Capacitor**: iOS native wrapper for App Store deployment
- **APNs**: Apple Push Notification service (configured via Edge Functions)

### Environment Variables Required
- `VITE_SUPABASE_URL`: Supabase project URL (https://gixzlhwwbspfoatdhqck.supabase.co)
- `VITE_SUPABASE_ANON_KEY`: Supabase anonymous key (stored as secret)

### For Edge Functions (in Supabase dashboard):
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key for admin operations
- `APNS_KEY_ID`: Apple Push Notification key ID
- `APNS_TEAM_ID`: Apple Developer Team ID
- `APNS_AUTH_KEY`: APNs authentication key

## Next Steps

### Before App Can Function:

1. **Deploy Database Schema**:
   ```bash
   # Install Supabase CLI
   npm install -g supabase
   
   # Login to Supabase
   supabase login
   
   # Link to project
   supabase link --project-ref gixzlhwwbspfoatdhqck
   
   # Push migrations
   supabase db push
   ```

2. **Deploy Edge Functions**:
   ```bash
   supabase functions deploy claim_delivery
   supabase functions deploy create_delivery
   supabase functions deploy send_chat_push
   ```

3. **Test Authentication**:
   - Create dealer account
   - Create driver account
   - Verify RLS policies work (dealers can't see other dealerships)

4. **Test Atomic Claiming**:
   - Create delivery as dealer
   - Attempt to claim with 2 drivers simultaneously
   - Verify only one succeeds

5. **Test Realtime**:
   - Open 2 browsers (dealer + driver)
   - Driver claims job
   - Verify dealer sees status change in real-time
   - Send messages, verify both see updates live

### Phase-Gated Validation

**Phase 1: Database & Security** ✅ Complete
- Schema migration created
- RLS policies defined
- Helper functions implemented

**Phase 2: Edge Functions** ✅ Complete
- Edge Functions created
- Atomic claim logic implemented
- Push notification stubs added

**Phase 3: Frontend & Realtime** ✅ Complete
- Supabase Auth integrated
- Realtime subscriptions implemented
- API wrapper using Supabase client

**Phase 4: iOS & App Store** 🔜 Pending
- Requires Supabase setup completion
- Capacitor build
- TestFlight deployment

## Project Structure

```
├── supabase/
│   ├── migrations/
│   │   └── 20241227000001_initial_schema.sql  # Complete schema + RLS
│   └── functions/
│       ├── claim_delivery/index.ts            # Atomic claim
│       ├── create_delivery/index.ts           # Job creation
│       └── send_chat_push/index.ts            # Push notifications
├── client/
│   └── src/
│       ├── lib/
│       │   ├── supabase.ts                    # Supabase client
│       │   └── api.ts                         # API wrapper
│       ├── pages/
│       │   ├── auth.tsx                       # Supabase Auth
│       │   ├── dealer/
│       │   │   ├── dashboard.tsx
│       │   │   └── create-delivery.tsx
│       │   └── driver/
│       │       ├── job-feed.tsx
│       │       └── active-job.tsx             # With Realtime
│       └── components/
│           └── layout.tsx                     # Auth state management
└── README.md                                  # Complete Supabase setup guide
```
