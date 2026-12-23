import { create } from 'zustand';
import type { Session } from '@biyahe/shared';
import { saveSession } from '../data/tokenStorage';

export const useAuth = create<{
  session: Session | null;
  ready: boolean;
  onboardingSeen: boolean;
  setOnboardingSeen: (seen: boolean) => void;
  setSession: (session: Session | null) => Promise<void>;
}>((set) => ({
  session: null,
  ready: false,
  onboardingSeen: false,
  setOnboardingSeen: (onboardingSeen) => set({ onboardingSeen }),
  setSession: async (session) => {
    await saveSession(session);
    set((state) => ({
      session,
      ready: true,
      onboardingSeen: session ? true : state.onboardingSeen,
    }));
  },
}));
