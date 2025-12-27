-- SwapRunn Phase 1: Complete Database Schema with RLS
-- This migration creates all tables, enums, policies, and functions

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE user_role AS ENUM ('salesperson', 'driver', 'dealer_admin');
CREATE TYPE delivery_status AS ENUM ('open', 'claimed', 'in_progress', 'completed', 'cancelled');

-- ============================================================================
-- TABLES
-- ============================================================================

-- Dealerships
CREATE TABLE IF NOT EXISTS dealerships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users (extends auth.users)
-- Important: This table references auth.users which is managed by Supabase Auth
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role user_role NOT NULL,
    dealership_id UUID REFERENCES dealerships(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Enforce single dealership membership
    -- Drivers may or may not have a dealership (independent vs fleet)
    CONSTRAINT role_dealership_check CHECK (
        (role = 'driver') OR 
        (role IN ('salesperson', 'dealer_admin') AND dealership_id IS NOT NULL)
    )
);

-- Deliveries
CREATE TABLE IF NOT EXISTS deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dealership_id UUID NOT NULL REFERENCES dealerships(id),
    created_by_user_id UUID NOT NULL REFERENCES users(id),
    
    pickup_address TEXT NOT NULL,
    dropoff_address TEXT NOT NULL,
    vehicle_info TEXT NOT NULL,
    notes TEXT,
    
    status delivery_status NOT NULL DEFAULT 'open',
    
    -- Claimed fields (nullable until claimed)
    claimed_by_driver_id UUID REFERENCES users(id),
    claimed_at TIMESTAMPTZ,
    
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages (1:1 chat between dealer and driver)
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Device Tokens (for push notifications)
CREATE TABLE IF NOT EXISTS device_tokens (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    platform TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, token)
);

-- ============================================================================
-- INDEXES for Performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_deliveries_dealership ON deliveries(dealership_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_claimed_by ON deliveries(claimed_by_driver_id);
CREATE INDEX IF NOT EXISTS idx_messages_delivery ON messages(delivery_id);
CREATE INDEX IF NOT EXISTS idx_users_dealership ON users(dealership_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE dealerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_tokens ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Get current user's dealership ID
CREATE OR REPLACE FUNCTION get_my_dealership_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT dealership_id FROM users WHERE id = auth.uid();
$$;

-- Get current user's role
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS user_role
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$;

-- Check if user is a driver
CREATE OR REPLACE FUNCTION is_driver()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role = 'driver' FROM users WHERE id = auth.uid();
$$;

-- ============================================================================
-- RLS POLICIES: Dealerships
-- ============================================================================

-- Users can view their own dealership
CREATE POLICY "Users can view their dealership"
ON dealerships FOR SELECT
USING (id = get_my_dealership_id());

-- ============================================================================
-- RLS POLICIES: Users
-- ============================================================================

-- Users can view other users in their dealership
CREATE POLICY "View dealership colleagues"
ON users FOR SELECT
USING (dealership_id = get_my_dealership_id() OR id = auth.uid());

-- Users can update their own record
CREATE POLICY "Update own profile"
ON users FOR UPDATE
USING (id = auth.uid());

-- Allow inserts during registration (handled by Edge Function or trigger)
CREATE POLICY "Insert own user record"
ON users FOR INSERT
WITH CHECK (id = auth.uid());

-- ============================================================================
-- RLS POLICIES: Deliveries
-- ============================================================================

-- Dealers can view deliveries from their dealership
CREATE POLICY "Dealers view own dealership deliveries"
ON deliveries FOR SELECT
USING (
    NOT is_driver() AND 
    dealership_id = get_my_dealership_id()
);

-- Drivers can view:
-- 1. All 'open' deliveries (marketplace)
-- 2. Deliveries they have claimed
CREATE POLICY "Drivers view marketplace and claimed deliveries"
ON deliveries FOR SELECT
USING (
    is_driver() AND (
        status = 'open' OR 
        claimed_by_driver_id = auth.uid()
    )
);

-- Only dealers can create deliveries
CREATE POLICY "Dealers create deliveries"
ON deliveries FOR INSERT
WITH CHECK (
    NOT is_driver() AND
    dealership_id = get_my_dealership_id() AND
    created_by_user_id = auth.uid()
);

-- Update policies:
-- Drivers can update deliveries they claimed (status changes)
-- Dealers can update their own dealership's deliveries
CREATE POLICY "Update delivery status"
ON deliveries FOR UPDATE
USING (
    (is_driver() AND claimed_by_driver_id = auth.uid()) OR
    (NOT is_driver() AND dealership_id = get_my_dealership_id())
);

-- ============================================================================
-- RLS POLICIES: Messages
-- ============================================================================

-- Messages visible only to participants:
-- - The dealership staff who created the delivery
-- - The driver who claimed the delivery
CREATE POLICY "View messages for delivery participants"
ON messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM deliveries d
        WHERE d.id = messages.delivery_id
        AND (
            -- Dealership staff can see their dealership's delivery messages
            (d.dealership_id = get_my_dealership_id()) OR
            -- Driver can see messages for deliveries they claimed
            (d.claimed_by_driver_id = auth.uid())
        )
    )
);

-- Only participants can send messages
CREATE POLICY "Send messages as participant"
ON messages FOR INSERT
WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
        SELECT 1 FROM deliveries d
        WHERE d.id = messages.delivery_id
        AND (
            d.dealership_id = get_my_dealership_id() OR
            d.claimed_by_driver_id = auth.uid()
        )
        -- Chat unlocked only after claimed
        AND d.status != 'open'
    )
);

-- ============================================================================
-- RLS POLICIES: Device Tokens
-- ============================================================================

-- Users can only manage their own tokens
CREATE POLICY "Manage own device tokens"
ON device_tokens FOR ALL
USING (user_id = auth.uid());

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Auto-update updated_at timestamp on deliveries
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_deliveries_updated_at
BEFORE UPDATE ON deliveries
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SEED DATA (Optional - for testing)
-- ============================================================================

-- Insert test dealerships
INSERT INTO dealerships (id, name, address) VALUES 
    ('d1111111-1111-1111-1111-111111111111', 'Prestige Motors', '123 Luxury Lane, Beverly Hills, CA'),
    ('d2222222-2222-2222-2222-222222222222', 'AutoHub Central', '456 Main St, Los Angeles, CA')
ON CONFLICT (id) DO NOTHING;

-- Note: Users will be created via Supabase Auth + Edge Function
-- The Edge Function will insert into the users table after auth.users is created
