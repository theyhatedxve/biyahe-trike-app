import type { Role } from '@biyahe/shared';
import { Redirect, Slot } from 'expo-router';
import { useAuth } from '../store/auth';

export function RoleGate({ role }: { role: Role }) {
  const session = useAuth((state) => state.session);
  if (!session) return <Redirect href="/(auth)/login" />;
  if (session.user.role !== role) return <Redirect href="/" />;
  return <Slot />;
}
