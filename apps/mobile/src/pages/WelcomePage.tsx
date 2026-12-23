import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Brand } from '../components/Screen';
import { Button } from '../components/Controls';
import { colors, ui } from '../theme/tokens';

type RoleChoice = 'passenger' | 'driver';

const roles: { value: RoleChoice; title: string; subtitle: string }[] = [
  {
    value: 'passenger',
    title: 'I’m a Passenger',
    subtitle: 'Book rides with fair upfront fares',
  },
  {
    value: 'driver',
    title: 'I’m a Trike Driver',
    subtitle: 'Accept trips & track daily cash',
  },
];

export default function WelcomePage() {
  const [role, setRole] = useState<RoleChoice>('passenger');

  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.brandRow}>
          <Brand />
          <Image
            source={require('../../../../assets/biyahe/png/symbol-color.png')}
            resizeMode="contain"
            accessibilityLabel="Biyahe tricycle mark"
            style={styles.symbol}
          />
        </View>

        <View style={styles.copy}>
          <Text style={styles.headline}>Ride across Calbayog with certainty.</Text>
          <Text style={styles.subtitle}>
            Book verified tricycles as a passenger or go online to accept local trips as a TODA
            driver.
          </Text>
        </View>

        <View style={styles.cards}>
          {roles.map((item) => {
            const active = role === item.value;
            return (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setRole(item.value)}
                style={({ pressed }) => [
                  styles.roleCard,
                  active && styles.roleCardActive,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.roleTitle}>{item.title}</Text>
                  <Text style={styles.roleSubtitle}>{item.subtitle}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <View style={styles.radioDot} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.actions}>
          <Button
            title="Create account"
            onPress={() => router.push({ pathname: '/(auth)/register', params: { role } })}
          />
          <Button
            title="Log in to existing account"
            secondary
            onPress={() => router.push('/(auth)/login')}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(passenger)')}
            style={styles.explore}
          >
            <Text style={styles.exploreText}>Explore Calbayog fare map first</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 28,
    justifyContent: 'space-between',
    gap: 28,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  symbol: { width: 42, height: 42 },
  copy: { gap: 12 },
  headline: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.muted,
  },
  cards: { gap: 12 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    minHeight: 82,
    shadowColor: '#0F1729',
    shadowOpacity: 0.04,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  roleCardActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  roleTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  roleSubtitle: { fontSize: 13, color: colors.muted },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.primary },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  actions: { gap: 12 },
  explore: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreText: { fontSize: 14, fontWeight: '600', color: colors.primary },
});
