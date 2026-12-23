import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  landmarks,
  pointSchema,
  type Discount,
  type FareEstimate,
  type Point,
} from '@biyahe/shared';
import { api } from '../data/api';
import { getCurrentCoords } from './getCurrentCoords';
import { reverseGeocodeCalbayog } from './searchPlaces';
import { useAuth } from '../store/auth';

export function usePassengerBooking() {
  const session = useAuth((state) => state.session);
  const [pickup, setPickup] = useState(landmarks[0]);
  const [dropoff, setDropoff] = useState(landmarks[1]);
  const [discountType, setDiscountType] = useState<Discount>(
    session?.user.discountType || 'none',
  );
  const [picker, setPicker] = useState<'pickup' | 'dropoff' | null>(null);
  const [mapField, setMapField] = useState<'pickup' | 'dropoff' | null>(null);
  const [requested, setRequested] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let active = true;
    void getCurrentCoords('Location permission is off.')
      .then((coords) => {
        if (!active) return;
        const point: Point = {
          lat: coords.latitude,
          lng: coords.longitude,
          label: 'My current location',
        };
        if (!pointSchema.safeParse(point).success) return;
        setPickup(point);
        void reverseGeocodeCalbayog(point.lat, point.lng).then((resolved) => {
          if (active && resolved) setPickup({ ...point, label: resolved });
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const estimate = useQuery({
    queryKey: ['estimate', session?.user.id, pickup, dropoff, discountType],
    queryFn: () => api<FareEstimate>('/fare/estimate', 'POST', { pickup, dropoff, discountType }),
    enabled: requested && !!session,
    retry: false,
  });

  const choose = (field: 'pickup' | 'dropoff', point: Point) => {
    const parsed = pointSchema.safeParse(point);
    if (!parsed.success) {
      setLocationError('Choose a location within the Calbayog service area.');
      return;
    }
    const setter = field === 'pickup' ? setPickup : setDropoff;
    setter(point);
    setRequested(false);
    setPicker(null);
    setMapField(null);
    setLocationError('');
    if (point.label === 'Pinned location' || point.label === 'My current location') {
      void reverseGeocodeCalbayog(point.lat, point.lng).then((resolved) => {
        if (resolved) setter({ ...point, label: resolved });
      });
    }
  };

  const swap = () => {
    setPickup(dropoff);
    setDropoff(pickup);
    setRequested(false);
  };

  const setDiscount = (value: Discount) => {
    setDiscountType(value);
    setRequested(false);
  };

  async function currentLocation() {
    setLocating(true);
    setLocationError('');
    try {
      const coords = await getCurrentCoords(
        'Location permission is off. Select a landmark or a map point instead.',
      );
      choose('pickup', {
        lat: coords.latitude,
        lng: coords.longitude,
        label: 'My current location',
      });
    } catch (error) {
      setLocationError(
        error instanceof Error ? error.message : 'Location unavailable. Choose a landmark instead.',
      );
    } finally {
      setLocating(false);
    }
  }

  return {
    session,
    pickup,
    dropoff,
    discountType,
    picker,
    mapField,
    requested,
    locationError,
    locating,
    estimate,
    fare: requested ? estimate.data : undefined,
    setPicker,
    setMapField,
    setRequested,
    setDiscount,
    choose,
    swap,
    currentLocation,
  };
}
