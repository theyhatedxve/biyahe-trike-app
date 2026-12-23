import { StyleSheet, Text, View } from 'react-native';
import { formatShiftTime, type DriverShift } from '../data/driverShift';
import { Button, Notice } from './Controls';
import { colors, ui } from '../theme/tokens';

export type ShiftAction = 'start' | 'pause' | 'resume' | 'finish';

export function DriverShiftCard({
  shift,
  todaZone,
  loading,
  error,
  onAction,
}: {
  shift: DriverShift;
  todaZone: string;
  loading: boolean;
  error?: string;
  onAction: (action: ShiftAction) => void;
}) {
  const headline =
    shift.status === 'active'
      ? 'On shift · Accepting rides'
      : shift.status === 'paused'
        ? 'Break time · Shift paused'
        : 'Ready for a new day?';

  const subtitle =
    shift.status === 'active' && shift.startedAt
      ? `Started at ${formatShiftTime(shift.startedAt)} · ${todaZone}`
      : shift.status === 'paused' && shift.pausedAt
        ? `Paused at ${formatShiftTime(shift.pausedAt)} · Resume when back`
        : shift.finishedAt
          ? `Last trip finished at ${formatShiftTime(shift.finishedAt)}`
          : todaZone;

  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <Text style={styles.title}>{headline}</Text>
        <Text style={ui.caption}>{subtitle}</Text>
      </View>

      <Notice message={error} />

      {shift.status === 'idle' ? (
        <Button title="Start a New Trip" loading={loading} onPress={() => onAction('start')} />
      ) : shift.status === 'paused' ? (
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button
              title="Finish the Trip"
              secondary
              loading={loading}
              onPress={() => onAction('finish')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Resume Trip" loading={loading} onPress={() => onAction('resume')} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button
              title="Take Break"
              secondary
              loading={loading}
              onPress={() => onAction('pause')}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Finish the Trip"
              variant="dark"
              loading={loading}
              onPress={() => onAction('finish')}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: colors.ink },
  actions: { flexDirection: 'row', gap: 10 },
});
