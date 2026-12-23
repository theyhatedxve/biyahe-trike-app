import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isActiveTrip, type Trip } from '@biyahe/shared';
import { api, ApiError } from '../data/api';
import { loadTrip, saveTrip, clearTrip, type SavedTrip } from '../data/tripCache';
import { useAuth } from '../store/auth';

export function useTrip(id?: string) {
  const userId = useAuth((state) => state.session?.user.id);
  const [saved, setSaved] = useState<(SavedTrip & { ownerId: string }) | null>(null);
  const [cacheError, setCacheError] = useState('');
  useEffect(() => {
    let current = true;
    setSaved(null);
    if (userId)
      void loadTrip(userId).then((value) => {
        if (current && value && (!id || value.trip.id === id))
          setSaved({ ...value, ownerId: userId });
      });
    return () => {
      current = false;
    };
  }, [userId, id]);
  const query = useQuery({
    queryKey: ['trip', userId, id || 'active'],
    queryFn: () => api<Trip | null>(id ? `/trips/${id}` : '/trips/active'),
    enabled: !!userId,
    refetchInterval: (state) =>
      state.state.data && !isActiveTrip(state.state.data) ? false : 4000,
    refetchIntervalInBackground: false,
    retry: false,
    staleTime: 0,
  });
  useEffect(() => {
    if (!userId || query.isError || query.isPending) return;
    let current = true;
    const persist = async () => {
      if (query.data && isActiveTrip(query.data)) {
        const value = await saveTrip(userId, query.data);
        if (current) {
          setSaved({ ...value, ownerId: userId });
          setCacheError('');
        }
      } else {
        await clearTrip(userId, id);
        if (current) setSaved(null);
      }
    };
    void persist().catch(() => {
      if (current)
        setCacheError('Trip details could not be saved on this device. Keep Biyahe connected.');
    });
    return () => {
      current = false;
    };
  }, [query.data, query.dataUpdatedAt, query.isError, query.isPending, userId, id]);
  const networkFailure =
    query.error instanceof ApiError && (query.error.status === 0 || query.error.status >= 500);
  const ownedCache =
    saved && saved.ownerId === userId && (!id || saved.trip.id === id) ? saved : null;
  const trip =
    query.data ??
    (networkFailure || query.isPending || query.fetchStatus === 'paused' ? ownedCache?.trip : null);
  return {
    ...query,
    trip,
    cacheError,
    savedAt: ownedCache?.savedAt,
    showingSaved: !!trip && (query.isError || query.fetchStatus === 'paused'),
  };
}
