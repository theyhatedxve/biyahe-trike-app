import * as Location from 'expo-location';

export async function getCurrentCoords(deniedMessage: string) {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error(deniedMessage);

  try {
    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return current.coords;
  } catch {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 300000 });
    if (last) return last.coords;
    const low = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Lowest,
    });
    return low.coords;
  }
}
