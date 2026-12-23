import { ActivityIndicator, View } from 'react-native';
import { colors } from '../theme/tokens';
export function LoadingState({ label = 'Loading trip details' }: { label?: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{ gap: 14, paddingVertical: 16 }}
    >
      <ActivityIndicator color={colors.primary} />
      {[100, 70, 85].map((width, index) => (
        <View
          key={index}
          style={{
            height: index === 0 ? 32 : 18,
            width: `${width}%`,
            borderRadius: 8,
            backgroundColor: '#E2E8F0',
          }}
        />
      ))}
    </View>
  );
}
