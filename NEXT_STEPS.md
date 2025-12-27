# 🚀 SwapRunn Next Steps

## ✅ Completed

- [x] Supabase project credentials configured
- [x] Environment variables set (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
- [x] Complete SQL migration with RLS policies created
- [x] Edge Functions implemented (claim_delivery, create_delivery, send_chat_push)
- [x] Frontend refactored to use Supabase Auth
- [x] Realtime subscriptions added for deliveries and messages
- [x] Express server removed, now using Vite only

## 🔴 CRITICAL: Required to Make App Functional

The app is currently **not functional** because the database schema and Edge Functions have not been deployed to your Supabase project yet.

### Step 1: Install Supabase CLI

```bash
npm install -g supabase
```

### Step 2: Login to Supabase

```bash
supabase login
```

This will open a browser window. Authorize the CLI to access your Supabase account.

### Step 3: Link to Your Project

```bash
supabase link --project-ref gixzlhwwbspfoatdhqck
```

When prompted, enter your database password (you set this when creating the Supabase project).

### Step 4: Deploy Database Schema

```bash
supabase db push
```

This will:
- Create all tables (dealerships, users, deliveries, messages, device_tokens)
- Enable Row Level Security (RLS) on all tables
- Create RLS policies for multi-tenant isolation
- Add indexes for performance
- Insert seed data (test dealerships)

**Expected Output**:
```
Applying migration 20241227000001_initial_schema.sql...
Migration complete!
```

### Step 5: Deploy Edge Functions

```bash
# Deploy all functions at once
supabase functions deploy claim_delivery
supabase functions deploy create_delivery
supabase functions deploy send_chat_push
```

**Expected Output** (for each function):
```
Deploying function claim_delivery...
Function deployed successfully!
```

### Step 6: Verify Deployment

```bash
# Check database tables
supabase db pull

# List deployed functions
supabase functions list
```

You should see:
- Tables: dealerships, users, deliveries, messages, device_tokens
- Functions: claim_delivery, create_delivery, send_chat_push

## 🧪 Testing the App

Once deployed, test the complete workflow:

### 1. Create Test Accounts

**Dealer Account**:
1. Go to http://localhost:5000
2. Click "Need an account? Sign up"
3. Fill in:
   - Name: John Dealer
   - Email: dealer@swaprunn.com
   - Password: password123
   - Role: Dealer / Salesperson
   - Dealership: Prestige Motors
4. Click "Create Account"

**Driver Account**:
1. Open an incognito/private window
2. Go to http://localhost:5000
3. Click "Need an account? Sign up"
4. Fill in:
   - Name: Mike Driver
   - Email: driver@swaprunn.com
   - Password: password123
   - Role: Independent Driver
5. Click "Create Account"

### 2. Test Dealer Flow

As dealer@swaprunn.com:

1. Click "New Delivery"
2. Fill in:
   - Pickup: 123 Beverly Hills Dr, CA
   - Dropoff: 456 Rodeo Drive, CA
   - Vehicle: 2024 Porsche 911 GT3
   - Notes: VIP client, white glove service
3. Click "Create Delivery"
4. Return to Dashboard → should see the delivery with status "OPEN"

### 3. Test Driver Flow

As driver@swaprunn.com (in incognito window):

1. Go to "Job Feed"
2. You should see the Porsche delivery
3. Click "Claim Job"
4. Should redirect to "My Jobs"
5. Verify chat is now unlocked (before it was locked)

### 4. Test Realtime Updates

Keep both browser windows open side-by-side:

**Driver Window**:
1. Go to "My Jobs"
2. Type a message: "Heading to pickup now"
3. Click Send

**Dealer Window**:
1. Should see the message appear in real-time (no refresh needed)
2. Reply: "Great, let me know when you arrive"

**Driver Window**:
1. Should see dealer's reply appear instantly

### 5. Test Atomic Claim (Race Condition Prevention)

This requires 2 driver accounts:

1. Create a second driver: driver2@swaprunn.com
2. Create a new delivery as dealer
3. Open the Job Feed in 2 browsers (driver1 and driver2)
4. Click "Claim Job" at the exact same time in both browsers
5. **Expected Result**: Only one should succeed, the other should see "Delivery already claimed"

This proves the Edge Function's atomic `WHERE status='open'` logic works!

## 📱 iOS Deployment (Optional - After Testing)

Once the web app works perfectly, deploy to iOS:

```bash
# Install Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/ios

# Initialize Capacitor
npx cap init

# Add iOS platform
npx cap add ios

# Build frontend
npm run build

# Sync with iOS
npx cap sync ios

# Open in Xcode
npx cap open ios
```

## 🔐 Security Verification

After deployment, verify RLS policies work:

### Test 1: Dealership Isolation

1. Create 2 dealers from different dealerships:
   - dealer1@swaprunn.com → Prestige Motors
   - dealer2@swaprunn.com → AutoHub Central
2. dealer1 creates a delivery
3. dealer2 logs in → should NOT see dealer1's delivery
4. ✅ Pass if dealer2 can't see dealer1's jobs

### Test 2: Chat Locked Until Claim

1. Create a delivery as dealer
2. Try to send a message before any driver claims it
3. ✅ Pass if message send fails (RLS blocks it)
4. Driver claims delivery
5. Try sending message again
6. ✅ Pass if message now succeeds

### Test 3: Drivers Can't Create Deliveries

1. Login as driver
2. Try calling the create_delivery Edge Function
3. ✅ Pass if it returns "Only dealers can create deliveries"

## 🐛 Troubleshooting

### "Error: Missing Supabase environment variables"

**Solution**: Environment variables are already set in Replit. If you see this error:
1. Restart the workflow: Click "Shell" → type `npm run dev`
2. Hard refresh browser (Cmd+Shift+R or Ctrl+Shift+R)

### "Error connecting to database"

**Solution**: 
1. Check if migration ran: `supabase db pull`
2. If no tables, re-run: `supabase db push`

### "Edge Function not found"

**Solution**:
1. Check deployment: `supabase functions list`
2. If missing, re-deploy: `supabase functions deploy claim_delivery`

### "Delivery already claimed" immediately

**Solution**: This means the atomic claim worked too well! Create a new delivery to test.

### Messages don't appear in real-time

**Solution**:
1. Check browser console for WebSocket errors
2. Verify Realtime is enabled in Supabase dashboard → Settings → API → Realtime
3. Check if subscription is active (should see green dot in Supabase dashboard)

## 📋 Production Checklist

Before deploying to production:

- [ ] All 3 Edge Functions deployed
- [ ] RLS policies tested and verified
- [ ] Atomic claim tested with race condition
- [ ] Realtime subscriptions working
- [ ] Push notifications configured (APNs keys)
- [ ] Error handling on all forms
- [ ] Loading states on all buttons
- [ ] Toast notifications for all actions
- [ ] Mobile responsive design tested
- [ ] Capacitor iOS build successful
- [ ] TestFlight internal testing complete
- [ ] App Store review submission ready

## 🎉 Success Criteria

You'll know everything works when:

✅ Dealer can create delivery  
✅ Delivery appears in driver's Job Feed instantly  
✅ Only one driver can claim (others get "already claimed")  
✅ Chat unlocks after claim  
✅ Messages appear in real-time (no refresh)  
✅ Dealer can't see other dealerships' jobs  
✅ Driver can complete delivery  

---

**Need Help?** Check the comprehensive README.md for detailed API docs, RLS policy reference, and architecture diagrams.
