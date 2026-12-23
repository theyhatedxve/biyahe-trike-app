import Constants from 'expo-constants';
import * as Location from 'expo-location';

export async function getCurrentCoords(deniedMessage: string) {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error(deniedMessage);

  try {
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return current.coords;
  } catch (error) {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 86400000 });
    if (last) return last.coords;
    try {
      const low = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Lowest,
      });
      return low.coords;
    } catch {
      if (__DEV__ && !Constants.isDevice) {
        return { latitude: 12.0672, longitude: 124.5961 };
      }
      throw error;
    }
  }
}
