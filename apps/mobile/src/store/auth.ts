import { create } from 'zustand';
import type { Session } from '@biyahe/shared';
import { saveSession } from '../data/tokenStorage';

export const useAuth = create<{
  session: Session | null;
  ready: boolean;
  setSession: (session: Session | null) => Promise<void>;
}>((set) => ({
  session: null,
  ready: false,
  setSession: async (session) => {
    await saveSession(session);
    set({ session, ready: true });
  },
}));
