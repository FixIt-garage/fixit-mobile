import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { Avatar } from '../components/Avatar';
import { BOTTOM_SHEET_RADIUS, BottomSheet } from '../components/BottomSheet';
import { Button } from '../components/Button';
import { HeroHeader } from '../components/HeroHeader';
import { InfoRow } from '../components/InfoRow';
import { Text } from '../components/Text';
import type { MainStackParamList } from '../navigation/AppNavigator';
import {
  LEAVE_ERROR,
  joinErrorMessage,
  useJoinVolunteerRequest,
  useLeaveVolunteerRequest,
  useVolunteerRequestDetail,
  volunteerJoinState,
  type VolunteerParticipant,
  type VolunteerRequestDetail,
} from '../src/api/volunteer';
import { formatLongDateTime, pluralUk } from '../src/format';
import { useTheme } from '../src/theme';

type Props = NativeStackScreenProps<MainStackParamList, 'VolunteerRequestDetails'>;

const MAX_AVATARS = 5;
const AVATAR_SIZE = 40;

export function neededText(joined: number, needed: number | null): string {
  if (needed === null) {
    return `Вже долучились: ${joined}`;
  }
  return `Потрібно ${needed} ${pluralUk(needed, 'майстер', 'майстри', 'майстрів')} · вже ${joined}`;
}

function participantInitials(firstName: string): string {
  return firstName.trim().slice(0, 2).toUpperCase();
}

function Participants({
  participants,
  total,
}: {
  participants: VolunteerParticipant[];
  total: number;
}) {
  const theme = useTheme();
  const shown = participants.slice(0, MAX_AVATARS);
  const rest = Math.max(total, participants.length) - shown.length;

  return (
    <View
      style={styles.avatars}
      accessibilityLabel={`Долучились: ${Math.max(total, participants.length)}`}
    >
      {shown.map((participant, index) => (
        <View
          key={participant.id}
          style={[
            styles.avatarRing,
            { borderColor: theme.colors.bg.surface, marginLeft: index === 0 ? 0 : -10 },
          ]}
        >
          <Avatar
            initials={participantInitials(participant.firstName)}
            uri={participant.avatarUrl ?? undefined}
            gradient="client"
            size={AVATAR_SIZE}
            radius={AVATAR_SIZE / 2}
          />
        </View>
      ))}
      {rest > 0 ? (
        <View
          style={[
            styles.avatarRing,
            styles.more,
            { borderColor: theme.colors.bg.surface, backgroundColor: theme.colors.bg.subtle },
          ]}
        >
          <Text variant="bodySmall" color="secondary">
            +{rest}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export type VolunteerRequestDetailsViewProps = {
  title: string;
  request?: VolunteerRequestDetail;
  loading?: boolean;
  loadError?: boolean;
  joining?: boolean;
  leaving?: boolean;
  actionError?: string;
  now?: Date;
  onBack: () => void;
  onRetry: () => void;
  onJoin: () => void;
  onLeave: () => void;
};

export function VolunteerRequestDetailsView({
  title,
  request,
  loading = false,
  loadError = false,
  joining = false,
  leaving = false,
  actionError,
  now,
  onBack,
  onRetry,
  onJoin,
  onLeave,
}: VolunteerRequestDetailsViewProps) {
  const theme = useTheme();
  const state = request ? volunteerJoinState(request, now) : null;

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.bg.inverse }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <HeroHeader
          kicker={request?.organizationName}
          title={request?.title ?? title}
          onBack={onBack}
          overlap={BOTTOM_SHEET_RADIUS}
        />

        <BottomSheet style={styles.sheet}>
          {request ? (
            <View style={[styles.content, { gap: theme.spacing.lg, paddingTop: theme.spacing.md }]}>
              {request.description ? <Text variant="body">{request.description}</Text> : null}

              <View style={{ gap: theme.spacing.lg }}>
                {request.eventDate ? (
                  <InfoRow icon="calendar" text={formatLongDateTime(request.eventDate)} />
                ) : null}
                {request.place ? <InfoRow icon="map-pin" text={request.place} /> : null}
                <InfoRow icon="user" text={neededText(request.joined, request.needed)} />
              </View>

              {request.participants.length > 0 ? (
                <View style={{ gap: theme.spacing.md }}>
                  <Text variant="bodyBold">Вже долучились</Text>
                  <Participants participants={request.participants} total={request.joined} />
                </View>
              ) : null}

              <View style={styles.spacer} />

              {state === 'joined' ? (
                <Text variant="bodySmall" color="success" style={styles.center}>
                  Ви в команді. Організація звʼяжеться з вами напередодні.
                </Text>
              ) : null}

              {actionError ? (
                <Text
                  variant="bodySmall"
                  color="error"
                  accessibilityRole="alert"
                  style={styles.center}
                >
                  {actionError}
                </Text>
              ) : null}

              {state === 'joined' ? (
                <Button
                  label="Скасувати участь"
                  variant="secondary"
                  loading={leaving}
                  onPress={() => {
                    if (!leaving) {
                      onLeave();
                    }
                  }}
                />
              ) : state === 'full' ? (
                <Button label="Місць немає" gradient="org" disabled />
              ) : state === 'finished' ? (
                <Button label="Набір завершено" gradient="org" disabled />
              ) : (
                <Button
                  label="Долучитися"
                  gradient="org"
                  loading={joining}
                  onPress={() => {
                    if (!joining) {
                      onJoin();
                    }
                  }}
                />
              )}
            </View>
          ) : loadError ? (
            <View style={[styles.centered, { gap: theme.spacing.md }]}>
              <Text variant="body" color="secondary" style={styles.center}>
                Не вдалося завантажити запит.
              </Text>
              <Button label="Спробувати ще раз" variant="secondary" onPress={onRetry} />
            </View>
          ) : loading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={theme.colors.text.secondary} />
            </View>
          ) : null}
        </BottomSheet>
      </ScrollView>
    </View>
  );
}

export default function VolunteerRequestDetailsScreen({ navigation, route }: Props) {
  const { requestId, title } = route.params;
  const detail = useVolunteerRequestDetail(requestId);
  const join = useJoinVolunteerRequest(requestId);
  const leave = useLeaveVolunteerRequest(requestId);

  const actionError = join.isError
    ? joinErrorMessage(join.error)
    : leave.isError
      ? LEAVE_ERROR
      : undefined;

  return (
    <VolunteerRequestDetailsView
      title={title}
      request={detail.data}
      loading={detail.isPending}
      loadError={detail.isError}
      joining={join.isPending}
      leaving={leave.isPending}
      actionError={actionError}
      onBack={() => navigation.goBack()}
      onRetry={() => {
        void detail.refetch();
      }}
      onJoin={() => {
        leave.reset();
        join.mutate(undefined, {
          onSuccess: (joined) =>
            navigation.navigate('VolunteerJoined', {
              eventDate: joined.eventDate?.toISOString() ?? null,
              address: joined.address ?? joined.place,
            }),
        });
      }}
      onLeave={() => {
        join.reset();
        leave.mutate();
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  sheet: {
    flex: 1,
    marginTop: -BOTTOM_SHEET_RADIUS,
  },
  content: {
    flex: 1,
  },
  spacer: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  center: {
    textAlign: 'center',
  },
  avatars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarRing: {
    width: AVATAR_SIZE + 4,
    height: AVATAR_SIZE + 4,
    borderRadius: (AVATAR_SIZE + 4) / 2,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    marginLeft: -10,
  },
});
