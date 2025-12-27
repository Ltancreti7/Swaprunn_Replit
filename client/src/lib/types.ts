export type UserRole = 'salesperson' | 'driver' | 'dealer_admin';

export type DeliveryStatus = 'open' | 'claimed' | 'in_progress' | 'completed' | 'cancelled';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  dealership_id?: string;
}

export interface Dealership {
  id: string;
  name: string;
  address: string;
}

export interface Delivery {
  id: string;
  dealership_id: string;
  created_by_user_id: string;
  pickup_address: string;
  dropoff_address: string;
  vehicle_info: string;
  notes?: string;
  status: DeliveryStatus;
  claimed_by_driver_id?: string;
  claimed_at?: string;
  completed_at?: string;
  created_at: string;
  price?: number; // Mock price for UI
}

export interface Message {
  id: string;
  delivery_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}
