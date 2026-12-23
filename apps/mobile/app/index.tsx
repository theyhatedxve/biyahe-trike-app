import { Redirect } from 'expo-router';
import { useAuth } from '../src/store/auth';
export default function Index() {
  const role = useAuth((state) => state.session?.user.role);
  if (role === 'driver') return <Redirect href="/(driver)" />;
  if (role === 'admin') return <Redirect href="/(admin)/approvals" />;
  return <Redirect href={role ? '/(passenger)' : '/(auth)/welcome'} />;
}
