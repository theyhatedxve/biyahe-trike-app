import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import {
  landmarks,
  pointSchema,
  type Discount,
  type FareEstimate,
  type Point,
} from '@biyahe/shared';
import { api } from '../data/api';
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
    (field === 'pickup' ? setPickup : setDropoff)(point);
    setRequested(false);
    setPicker(null);
    setMapField(null);
    setLocationError('');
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
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Location permission is off. Select a landmark or a map point instead.');
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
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
