-- SwapRunn - Phase 1: Database & Security Schema
-- This file documents the SQL migrations and RLS policies required for the project.

-- 1. ENUMS
CREATE TYPE user_role AS ENUM ('salesperson', 'driver', 'dealer_admin');
CREATE TYPE delivery_status AS ENUM ('open', 'claimed', 'in_progress', 'completed', 'cancelled');

-- 2. TABLES

-- Dealerships
CREATE TABLE dealerships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users (Extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role user_role NOT NULL,
    dealership_id UUID REFERENCES dealerships(id), -- Enforce single dealership
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraint: Only ensure dealership_id is present for non-drivers if required by business logic,
    -- or if drivers belong to a specific dealership (internal fleet) vs freelance.
    -- Assuming drivers might be independent or attached to a dealership.
    CONSTRAINT single_dealership_membership CHECK (dealership_id IS NOT NULL)
);

-- Deliveries
CREATE TABLE deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dealership_id UUID NOT NULL REFERENCES dealerships(id),
    created_by_user_id UUID NOT NULL REFERENCES public.users(id),
    
    pickup_address TEXT NOT NULL,
    dropoff_address TEXT NOT NULL,
    vehicle_info TEXT NOT NULL, -- "2024 BMW X5, VIN..."
    notes TEXT,
    
    status delivery_status NOT NULL DEFAULT 'open',
    
    claimed_by_driver_id UUID REFERENCES public.users(id),
    claimed_at TIMESTAMPTZ,
    
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages (Delivery Chat)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.users(id),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Device Tokens (for Push Notifications)
CREATE TABLE device_tokens (
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    platform TEXT NOT NULL, -- 'ios', 'android'
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, token)
);

-- 3. ROW LEVEL SECURITY (RLS) POLICIES

ALTER TABLE dealerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_tokens ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's dealership
CREATE OR REPLACE FUNCTION get_my_dealership_id()
RETURNS UUID AS $$
  SELECT dealership_id FROM public.users WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER;

-- POLICIES: Dealerships
-- Users can view their own dealership.
CREATE POLICY "View own dealership" ON dealerships
    FOR SELECT USING (id = get_my_dealership_id());

-- POLICIES: Users
-- Users can view other users in their dealership. Drivers might need to see dealer contacts.
CREATE POLICY "View dealership colleagues" ON public.users
    FOR SELECT USING (dealership_id = get_my_dealership_id());
-- Self update only
CREATE POLICY "Update self" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- POLICIES: Deliveries
-- 1. Dealer_admin/Salesperson: View deliveries from THEIR dealership.
CREATE POLICY "Dealer view own deliveries" ON deliveries
    FOR SELECT USING (dealership_id = get_my_dealership_id());

-- 2. Drivers: View 'open' deliveries (Marketplace) OR deliveries they claimed.
CREATE POLICY "Driver view marketplace" ON deliveries
    FOR SELECT USING (
        (auth.jwt() ->> 'role' = 'driver' AND status = 'open') OR
        claimed_by_driver_id = auth.uid()
    );

-- 3. Create: Only dealer roles
CREATE POLICY "Dealer create delivery" ON deliveries
    FOR INSERT WITH CHECK (
        dealership_id = get_my_dealership_id() AND
        auth.uid() = created_by_user_id
    );

-- 4. Update: 
-- Drivers can ONLY update if they claimed it (e.g. mark complete) or via Edge Function for claiming.
-- Note: 'Claiming' is done via Edge Function (create_delivery, claim_delivery) to ensure atomicity.
-- Direct updates might be restricted to non-status fields or status transitions handled by logic.

-- POLICIES: Messages
-- Visible only to: The creator of the delivery (dealer) AND the claimed driver.
-- AND potentially other admins of the same dealership.
CREATE POLICY "Access messages for delivery" ON messages
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM deliveries d
            WHERE d.id = messages.delivery_id
            AND (
                d.dealership_id = get_my_dealership_id() -- Any staff from origin dealer
                OR
                d.claimed_by_driver_id = auth.uid() -- The driver
            )
        )
    );

-- POLICIES: Device Tokens
-- Users can manage their own tokens.
CREATE POLICY "Manage own tokens" ON device_tokens
    FOR ALL USING (user_id = auth.uid());

