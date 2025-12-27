import { create } from 'zustand';
import type { User } from './types';

interface AppState {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
}

export const useStore = create<AppState>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
}));
