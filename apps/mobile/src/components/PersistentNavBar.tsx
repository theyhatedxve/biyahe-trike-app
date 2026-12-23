import { router, usePathname } from 'expo-router';
import { useAuth } from '../store/auth';
import { BottomTabBar } from './BottomTabBar';

const NAV_PATHS = new Set(['/', '/history', '/profile']);

export function PersistentNavBar() {
  const pathname = usePathname();
  const session = useAuth((state) => state.session);
  const role = session?.user.role;

  if (!NAV_PATHS.has(pathname) || role === 'admin') return null;

  const isDriver = role === 'driver';
  const isHome = pathname === '/';
  const isHistory = pathname === '/history';
  const isProfile = pathname === '/profile';

  return (
    <BottomTabBar
      items={[
        {
          key: 'history',
          label: 'History',
          active: isHistory,
          onPress: () => {
            if (!isHistory) router.replace('/history');
          },
        },
        {
          key: isDriver ? 'drive' : 'ride',
          label: isDriver ? 'Drive' : 'Ride',
          active: isHome,
          featured: true,
          onPress: () => {
            if (!isHome) router.replace('/');
          },
        },
        {
          key: 'profile',
          label: 'Profile',
          active: isProfile,
          onPress: () => {
            if (!isProfile) router.replace(session ? '/profile' : '/(auth)/login');
          },
        },
      ]}
    />
  );
}
