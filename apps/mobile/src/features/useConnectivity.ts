import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { focusManager, onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';

export function useConnectivity() {
  useEffect(() => {
    const apply = (state: Network.NetworkState) =>
      onlineManager.setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    void Network.getNetworkStateAsync()
      .then(apply)
      .catch(() => {});
    const connection = Network.addNetworkStateListener(apply);
    const foreground = AppState.addEventListener('change', (state) => {
      if (Platform.OS !== 'web') focusManager.setFocused(state === 'active');
    });
    return () => {
      connection.remove();
      foreground.remove();
    };
  }, []);
}
