import { useMemo, useState, type ReactNode } from 'react';
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/tokens';

export function DraggableMapSheet({
  map,
  children,
  peekLabel = 'Show details',
  defaultMapHeight = 270,
}: {
  map: ReactNode;
  children: ReactNode;
  peekLabel?: string;
  defaultMapHeight?: number;
}) {
  const [fullMap, setFullMap] = useState(false);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 8,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 28) setFullMap(true);
          else if (gesture.dy < -28) setFullMap(false);
        },
      }),
    [],
  );

  return (
    <View style={styles.root}>
      <View style={fullMap ? styles.fullMap : [styles.mapWrap, { height: defaultMapHeight }]}>
        {map}
      </View>

      <View style={[styles.sheet, fullMap && styles.sheetCollapsed]}>
        <View {...panResponder.panHandlers}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fullMap ? 'Expand sheet' : 'Collapse sheet to full screen map'}
            onPress={() => setFullMap((prev) => !prev)}
            style={styles.handleHit}
          >
            <View style={styles.handle} />
            {fullMap && (
              <View style={styles.peekRow}>
                <Ionicons name="chevron-up" size={16} color={colors.primary} />
                <Text style={styles.peekText}>{peekLabel}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {!fullMap && (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetContent}
          >
            {children}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  mapWrap: { backgroundColor: '#E6F0EC' },
  fullMap: { flex: 1, backgroundColor: '#E6F0EC' },
  sheet: {
    flex: 1,
    marginTop: -22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: '#0F1729',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
    elevation: 8,
  },
  sheetCollapsed: {
    flex: 0,
    paddingBottom: 6,
  },
  handleHit: {
    paddingTop: 12,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  handle: {
    height: 4,
    width: 44,
    backgroundColor: colors.borderStrong,
    borderRadius: 2,
  },
  peekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  peekText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  sheetContent: {
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 16,
  },
});
