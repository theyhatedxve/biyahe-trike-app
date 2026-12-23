import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Brand } from '../components/Screen';
import { Button } from '../components/Controls';
import { colors, ui } from '../theme/tokens';

export default function WelcomePage() {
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
            Book verified tricycles with fair upfront fares. Sign in with your passenger, driver,
            or TODA admin account.
          </Text>
        </View>

        <View style={styles.featureCard}>
          <View style={styles.featureIcon}>
            <Ionicons name="shield-checkmark" size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.featureTitle}>TODA-verified drivers</Text>
            <Text style={styles.featureSub}>
              Every driver account is licensed, plate-verified, and issued by Calbayog TODA Admin.
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            title="Create passenger account"
            onPress={() => router.push('/(auth)/register')}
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
  subtitle: { fontSize: 15, lineHeight: 23, color: colors.muted },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.pale,
    borderRadius: 18,
    padding: 18,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  featureSub: { fontSize: 13, lineHeight: 19, color: colors.dark },
  actions: { gap: 12 },
  explore: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  exploreText: { fontSize: 14, fontWeight: '600', color: colors.primary },
});
