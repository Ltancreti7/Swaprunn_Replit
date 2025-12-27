import { supabase } from "./supabase";
import type { User, Delivery, Message } from "./types";

// Authentication API
export const authAPI = {
  async signUp(email: string, password: string, fullName: string, role: string, dealershipId?: string) {
    // Create auth user
    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) throw signUpError;
    if (!authData.user) throw new Error('Signup failed');

    // Insert user profile
    const { error: profileError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email,
        full_name: fullName,
        role: role as any,
        dealership_id: dealershipId || null,
      });

    if (profileError) throw profileError;

    return authData.user;
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data.user;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  },

  async getUser(): Promise<User | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (!profile) return null;

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
      dealershipId: profile.dealership_id,
    };
  },
};

// Deliveries API
export const deliveriesAPI = {
  async list(): Promise<Delivery[]> {
    const { data, error } = await supabase
      .from('deliveries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(d => ({
      id: d.id,
      dealershipId: d.dealership_id,
      createdByUserId: d.created_by_user_id,
      pickupAddress: d.pickup_address,
      dropoffAddress: d.dropoff_address,
      vehicleInfo: d.vehicle_info,
      notes: d.notes,
      status: d.status,
      claimedByDriverId: d.claimed_by_driver_id,
      claimedAt: d.claimed_at,
      completedAt: d.completed_at,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  },

  async create(data: {
    pickupAddress: string;
    dropoffAddress: string;
    vehicleInfo: string;
    notes?: string;
  }): Promise<Delivery> {
    // Call Edge Function
    const { data: result, error } = await supabase.functions.invoke('create_delivery', {
      body: {
        pickup_address: data.pickupAddress,
        dropoff_address: data.dropoffAddress,
        vehicle_info: data.vehicleInfo,
        notes: data.notes,
      },
    });

    if (error) throw error;
    if (!result.success) throw new Error(result.error || 'Failed to create delivery');

    const d = result.delivery;
    return {
      id: d.id,
      dealershipId: d.dealership_id,
      createdByUserId: d.created_by_user_id,
      pickupAddress: d.pickup_address,
      dropoffAddress: d.dropoff_address,
      vehicleInfo: d.vehicle_info,
      notes: d.notes,
      status: d.status,
      claimedByDriverId: d.claimed_by_driver_id,
      claimedAt: d.claimed_at,
      completedAt: d.completed_at,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    };
  },

  async claim(deliveryId: string): Promise<Delivery> {
    // Call Edge Function for atomic claim
    const { data: result, error } = await supabase.functions.invoke('claim_delivery', {
      body: { delivery_id: deliveryId },
    });

    if (error) throw error;
    if (!result.success) throw new Error(result.error || 'Failed to claim delivery');

    const d = result.delivery;
    return {
      id: d.id,
      dealershipId: d.dealership_id,
      createdByUserId: d.created_by_user_id,
      pickupAddress: d.pickup_address,
      dropoffAddress: d.dropoff_address,
      vehicleInfo: d.vehicle_info,
      notes: d.notes,
      status: d.status,
      claimedByDriverId: d.claimed_by_driver_id,
      claimedAt: d.claimed_at,
      completedAt: d.completed_at,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    };
  },

  async updateStatus(deliveryId: string, status: string): Promise<Delivery> {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (status === 'completed') {
      updateData.completed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('deliveries')
      .update(updateData)
      .eq('id', deliveryId)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      dealershipId: data.dealership_id,
      createdByUserId: data.created_by_user_id,
      pickupAddress: data.pickup_address,
      dropoffAddress: data.dropoff_address,
      vehicleInfo: data.vehicle_info,
      notes: data.notes,
      status: data.status,
      claimedByDriverId: data.claimed_by_driver_id,
      claimedAt: data.claimed_at,
      completedAt: data.completed_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },
};

// Messages API
export const messagesAPI = {
  async list(deliveryId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('delivery_id', deliveryId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return data.map(m => ({
      id: m.id,
      deliveryId: m.delivery_id,
      senderId: m.sender_id,
      content: m.content,
      createdAt: m.created_at,
    }));
  },

  async send(deliveryId: string, content: string): Promise<Message> {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        delivery_id: deliveryId,
        content,
        sender_id: (await supabase.auth.getUser()).data.user!.id,
      })
      .select()
      .single();

    if (error) throw error;

    // TODO: Call Edge Function to send push notification
    // await supabase.functions.invoke('send_chat_push', { body: { message_id: data.id } });

    return {
      id: data.id,
      deliveryId: data.delivery_id,
      senderId: data.sender_id,
      content: data.content,
      createdAt: data.created_at,
    };
  },
};
