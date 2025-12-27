import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Database types (generated from schema)
export type UserRole = 'salesperson' | 'driver' | 'dealer_admin';
export type DeliveryStatus = 'open' | 'claimed' | 'in_progress' | 'completed' | 'cancelled';

export interface Database {
  public: {
    Tables: {
      dealerships: {
        Row: {
          id: string;
          name: string;
          address: string;
          created_at: string;
        };
      };
      users: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          dealership_id: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          dealership_id?: string | null;
        };
      };
      deliveries: {
        Row: {
          id: string;
          dealership_id: string;
          created_by_user_id: string;
          pickup_address: string;
          dropoff_address: string;
          vehicle_info: string;
          notes: string | null;
          status: DeliveryStatus;
          claimed_by_driver_id: string | null;
          claimed_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      messages: {
        Row: {
          id: string;
          delivery_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
      };
    };
  };
}
