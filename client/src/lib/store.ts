import { create } from 'zustand';
import { User, Delivery, Message, Dealership } from './types';

// MOCK DATA
const MOCK_DEALERSHIP: Dealership = {
  id: 'd1',
  name: 'Prestige Motors API',
  address: '123 Luxury Lane, Beverly Hills, CA'
};

const MOCK_USERS: User[] = [
  { id: 'u1', email: 'dealer@test.com', full_name: 'Alex Sales', role: 'salesperson', dealership_id: 'd1' },
  { id: 'u2', email: 'driver@test.com', full_name: 'Max Speed', role: 'driver' },
];

const MOCK_DELIVERIES: Delivery[] = [
  {
    id: 'del1',
    dealership_id: 'd1',
    created_by_user_id: 'u1',
    pickup_address: 'Prestige Motors API',
    dropoff_address: '456 Hollywood Blvd',
    vehicle_info: '2024 Porsche 911 GT3 (Shark Blue)',
    status: 'open',
    created_at: new Date(Date.now() - 1000000).toISOString(),
    price: 150
  },
  {
    id: 'del2',
    dealership_id: 'd1',
    created_by_user_id: 'u1',
    pickup_address: 'Prestige Motors API',
    dropoff_address: '789 Sunset Strip',
    vehicle_info: '2023 Mercedes G63 AMG',
    status: 'claimed',
    claimed_by_driver_id: 'u2',
    claimed_at: new Date(Date.now() - 500000).toISOString(),
    created_at: new Date(Date.now() - 2000000).toISOString(),
    price: 200
  }
];

const MOCK_MESSAGES: Message[] = [
  { id: 'm1', delivery_id: 'del2', sender_id: 'u1', content: 'Key is at the front desk.', created_at: new Date(Date.now() - 400000).toISOString() },
  { id: 'm2', delivery_id: 'del2', sender_id: 'u2', content: 'Got it, loading up now.', created_at: new Date(Date.now() - 300000).toISOString() }
];

interface AppState {
  currentUser: User | null;
  users: User[];
  deliveries: Delivery[];
  messages: Message[];
  
  // Actions
  login: (email: string, role: string) => void;
  logout: () => void;
  
  createDelivery: (delivery: Omit<Delivery, 'id' | 'created_at' | 'status' | 'dealership_id' | 'created_by_user_id'>) => void;
  claimDelivery: (deliveryId: string) => void;
  completeDelivery: (deliveryId: string) => void;
  sendMessage: (deliveryId: string, content: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  currentUser: null,
  users: MOCK_USERS,
  deliveries: MOCK_DELIVERIES,
  messages: MOCK_MESSAGES,

  login: (email, role) => {
    // Simple mock login
    const user = get().users.find(u => u.email === email) || {
      id: `u${Math.random()}`,
      email,
      full_name: email.split('@')[0],
      role: role as any,
      dealership_id: role !== 'driver' ? 'd1' : undefined
    };
    set({ currentUser: user });
  },

  logout: () => set({ currentUser: null }),

  createDelivery: (data) => {
    const user = get().currentUser;
    if (!user || user.role === 'driver') return;

    const newDelivery: Delivery = {
      id: `del${Date.now()}`,
      ...data,
      dealership_id: user.dealership_id!,
      created_by_user_id: user.id,
      status: 'open',
      created_at: new Date().toISOString(),
      price: Math.floor(Math.random() * 200) + 50
    };

    set(state => ({ deliveries: [newDelivery, ...state.deliveries] }));
  },

  claimDelivery: (deliveryId) => {
    const user = get().currentUser;
    if (!user || user.role !== 'driver') return;

    set(state => ({
      deliveries: state.deliveries.map(d => 
        d.id === deliveryId && d.status === 'open'
          ? { ...d, status: 'claimed', claimed_by_driver_id: user.id, claimed_at: new Date().toISOString() }
          : d
      )
    }));
  },

  completeDelivery: (deliveryId) => {
     set(state => ({
      deliveries: state.deliveries.map(d => 
        d.id === deliveryId
          ? { ...d, status: 'completed', completed_at: new Date().toISOString() }
          : d
      )
    }));
  },

  sendMessage: (deliveryId, content) => {
    const user = get().currentUser;
    if (!user) return;

    const newMessage: Message = {
      id: `m${Date.now()}`,
      delivery_id: deliveryId,
      sender_id: user.id,
      content,
      created_at: new Date().toISOString()
    };

    set(state => ({ messages: [...state.messages, newMessage] }));
  }
}));
