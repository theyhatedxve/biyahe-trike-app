import { Redirect } from 'expo-router';
import { useAuth } from '../src/store/auth';
export default function Index() {
  const role = useAuth((state) => state.session?.user.role);
  const onboardingSeen = useAuth((state) => state.onboardingSeen);
  if (role === 'driver') return <Redirect href="/(driver)" />;
  if (role === 'admin') return <Redirect href="/(admin)/approvals" />;
  if (role) return <Redirect href="/(passenger)" />;
  return <Redirect href={onboardingSeen ? '/(auth)/welcome' : '/(auth)/onboarding'} />;
}
