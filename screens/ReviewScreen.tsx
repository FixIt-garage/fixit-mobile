import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MainStackParamList } from '../navigation/AppNavigator';
import {
  REVIEW_COMMENT_MAX,
  REVIEW_TAGS,
  reviewErrorMessage,
  useCreateReview,
  type ReviewInput,
  type ReviewTag,
  type ReviewTarget,
} from '../src/api/reviews';
import { useTheme } from '../src/theme';
import { Avatar } from '../components/Avatar';
import { BackBar } from '../components/BackBar';
import { Button } from '../components/Button';
import { ChipGroup, type ChipOption } from '../components/ChipGroup';
import { getInitials } from '../components/MasterCard';
import { NutRating } from '../components/NutRating';
import { Text } from '../components/Text';
import { TextArea } from '../components/TextArea';

type Props = NativeStackScreenProps<MainStackParamList, 'Review'>;

const NUT_SIZE = 48;
const NUT_GAP = 12;

const RATING_WORDS = ['', 'погано', 'так собі', 'нормально', 'добре', 'чудово'];

const TAG_OPTIONS: readonly ChipOption<ReviewTag>[] = REVIEW_TAGS.map((tag) => ({
  value: tag,
  label: tag,
}));

export function ratingLabel(rating: number): string {
  return rating > 0 ? `${rating} з 5 · ${RATING_WORDS[rating]}` : 'Оберіть оцінку';
}

export function reviewQuestion(target?: ReviewTarget): string {
  const name = target?.name.trim();
  if (!target || !name) {
    return 'Як вам робота?';
  }
  if (target.kind === 'service_center') {
    return `Як вам сервіс «${name}»?`;
  }
  return `Як попрацював ${name.split(/\s+/)[0]}?`;
}

export type ReviewViewProps = {
  target?: ReviewTarget;
  requestTitle: string;
  sending?: boolean;
  error?: string;
  onSubmit: (input: ReviewInput) => void;
  onBack?: () => void;
};

export function ReviewView({
  target,
  requestTitle,
  sending = false,
  error,
  onSubmit,
  onBack,
}: ReviewViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<ReviewTag[]>([]);
  const [comment, setComment] = useState('');

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.bg.screen }]}>
      <BackBar title="Оцінка роботи" onBack={onBack} />

      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: theme.layout.screenPadding,
            gap: theme.spacing.xl,
          }}
        >
          <View style={[styles.center, { gap: theme.spacing.sm }]}>
            <Avatar
              initials={getInitials(target?.name ?? '') || '?'}
              gradient={target?.kind === 'service_center' ? 'center' : 'client'}
              size={80}
              radius={20}
            />
            <Text
              variant="h2"
              accessibilityRole="header"
              style={[styles.centerText, { marginTop: theme.spacing.sm }]}
            >
              {reviewQuestion(target)}
            </Text>
            <Text variant="body" color="secondary" numberOfLines={2} style={styles.centerText}>
              {requestTitle}
            </Text>
          </View>

          <View style={[styles.center, { gap: theme.spacing.md }]}>
            <NutRating
              mode="input"
              value={rating}
              onChange={setRating}
              size={NUT_SIZE}
              gap={NUT_GAP}
            />
            <Text variant="labelMono" color="secondary">
              {ratingLabel(rating)}
            </Text>
          </View>

          <ChipGroup
            mode="multiple"
            layout="wrap"
            align="center"
            options={TAG_OPTIONS}
            value={tags}
            onChange={setTags}
          />

          <TextArea
            label="Коментар (необовʼязково)"
            placeholder="Що сподобалось, що можна покращити?"
            maxLength={REVIEW_COMMENT_MAX}
            value={comment}
            onChangeText={setComment}
          />
        </ScrollView>

        <View
          style={{
            paddingHorizontal: theme.layout.screenPadding,
            paddingTop: theme.spacing.md,
            paddingBottom: Math.max(insets.bottom, theme.layout.bottomInset),
            gap: theme.spacing.sm,
          }}
        >
          {error ? (
            <Text variant="bodySmall" color="error" accessibilityRole="alert" style={styles.centerText}>
              {error}
            </Text>
          ) : null}
          <Button
            label="Надіслати відгук"
            disabled={rating === 0}
            loading={sending}
            onPress={() => onSubmit({ rating, tags, comment })}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

export default function ReviewScreen({ navigation, route }: Props) {
  const { issueId, title, target } = route.params;
  const review = useCreateReview(issueId);

  return (
    <ReviewView
      target={target}
      requestTitle={title}
      sending={review.isPending}
      error={review.isError ? reviewErrorMessage(review.error) : undefined}
      onSubmit={(input) => {
        if (review.isPending) {
          return;
        }
        review.mutate(input, {
          onSuccess: () => navigation.replace('ReviewThanks'),
        });
      }}
      onBack={() => navigation.goBack()}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
});
