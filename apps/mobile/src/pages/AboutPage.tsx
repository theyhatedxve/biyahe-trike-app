import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Brand, Screen } from '../components/Screen';
import { colors, ui } from '../theme/tokens';

const ITEMS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}[] = [
  {
    icon: 'shield-checkmark-outline',
    title: 'What data we collect',
    body: 'Your name, email, mobile number, and profile photo are used strictly for account sign-in and rider–driver safety verification. Phone numbers are encrypted in storage.',
  },
  {
    icon: 'location-outline',
    title: 'Location & route records',
    body: 'GPS is used only when setting your pickup, matching nearby verified drivers, and recording the route taken during an active ride.',
  },
  {
    icon: 'map-outline',
    title: 'Anonymous landmarks',
    body: 'New pickup and drop-off spots in Calbayog help improve shared landmark search for everyone. Individual user identities are never attached to saved landmarks.',
  },
  {
    icon: 'trash-outline',
    title: 'Account deletion & anonymized records',
    body: 'When you delete your account in Profile, your name, email, phone number, profile photo, password, and active sessions are permanently erased. An anonymized "Deleted User" stub is kept solely so the other party’s completed trip records, driver earnings, and safety logs remain intact. You can register a new account with the same email or phone anytime.',
  },
];

export default function AboutPage() {
  return (
    <Screen back title="ABOUT BIYAHE">
      <View style={styles.hero}>
        <Brand size="md" />
        <Text style={styles.heroTitle}>Transparent tricycle rides for Calbayog City</Text>
        <Text style={ui.body}>
          Biyahe connects passengers with TODA-verified tricycle drivers using upfront city fare
          rules and 0% platform cut on driver cash earnings.
        </Text>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={styles.sectionHeading}>Data & Privacy Disclaimer</Text>
        <View style={styles.listCard}>
          {ITEMS.map((item, idx) => (
            <View key={item.title}>
              {idx > 0 && <View style={ui.divider} />}
              <View style={styles.row}>
                <View style={styles.iconWrap}>
                  <Ionicons name={item.icon} size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemBody}>{item.body}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.footerCard}>
        <Text style={styles.footerTitle}>Biyahe v0.1.0</Text>
        <Text style={ui.caption}>Built for Calbayog City, Samar · Map data © OpenStreetMap</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
    gap: 10,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
    lineHeight: 26,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 6,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.pale,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  itemBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  footerCard: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  footerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
});
