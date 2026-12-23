import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import type { DriverProfile } from '@biyahe/shared';
import { api } from '../data/api';
import { useAuth } from '../store/auth';
import { create } from 'zustand';

export const useDriverPresence = create<{ error: string }>(() => ({ error: '' }));

// Mounted in the root so updates continue when the driver opens an active trip.
export function useDriverLocation() {
  const session = useAuth((state) => state.session);
  const profile = useQuery({
    queryKey: ['driver', session?.user.id],
    queryFn: () => api<DriverProfile | null>('/drivers/me'),
    enabled: session?.user.role === 'driver',
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
  useEffect(() => {
    if (session?.user.role !== 'driver' || !profile.data?.isOnline) return;
    let active = true;
    let pending = false;
    const ping = async () => {
      if (pending || AppState.currentState !== 'active') return;
      pending = true;
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted)
          throw new Error('Allow location access and keep Biyahe open to receive nearby requests.');
        const { coords } = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active || useAuth.getState().session?.user.id !== session.user.id) return;
        await api('/drivers/location', 'PATCH', { lat: coords.latitude, lng: coords.longitude });
        if (active) useDriverPresence.setState({ error: '' });
      } catch {
        if (active)
          useDriverPresence.setState({
            error:
              'Location is not updating. Check GPS and keep Biyahe open. Requests require a fresh location.',
          });
      } finally {
        pending = false;
      }
    };
    void ping();
    const timer = setInterval(() => {
      void ping();
    }, 30000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void ping();
    });
    return () => {
      active = false;
      clearInterval(timer);
      listener.remove();
      useDriverPresence.setState({ error: '' });
    };
  }, [session?.user.id, session?.user.role, profile.data?.isOnline]);
}
