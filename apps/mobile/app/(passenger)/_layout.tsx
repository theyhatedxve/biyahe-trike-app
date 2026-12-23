import { Redirect, Slot } from 'expo-router';
import { useAuth } from '../../src/store/auth';
export default function PassengerLayout() {
  const role = useAuth((state) => state.session?.user.role);
  if (role && role !== 'passenger') return <Redirect href="/" />;
  return <Slot />;
}
