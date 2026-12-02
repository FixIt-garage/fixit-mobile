import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '../../api/client';
import { withMock } from './mock';

export const REVIEW_TAGS = [
  'Вчасно',
  'Якісно',
  'Ввічливо',
  'Чесна ціна',
  'Прибрав за собою',
] as const;

export type ReviewTag = (typeof REVIEW_TAGS)[number];

export const REVIEW_COMMENT_MAX = 2000;

export type ReviewInput = {
  rating: number;
  tags: ReviewTag[];
  comment: string;
};

export type ReviewBody = {
  rating: number;
  tags: ReviewTag[];
  comment: string | null;
};

export function buildReviewBody(input: ReviewInput): ReviewBody {
  const comment = input.comment.trim();
  return {
    rating: input.rating,
    tags: input.tags,
    comment: comment || null,
  };
}

export function reviewErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    const detail = (error.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string' && detail.includes('completed')) {
      return 'Відгук можна залишити лише для виконаної заявки.';
    }
    return 'Відгук на цю заявку вже залишено.';
  }
  return 'Не вдалося надіслати відгук. Спробуйте ще раз.';
}

export function createReview(issueId: number, input: ReviewInput): Promise<void> {
  return withMock(
    async () => {
      await apiRequest<unknown>(`/issues/${issueId}/review`, {
        method: 'POST',
        body: buildReviewBody(input),
      });
    },
    () => undefined,
  );
}

export function useCreateReview(issueId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ReviewInput) => createReview(issueId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
      void queryClient.invalidateQueries({ queryKey: ['masters'] });
    },
  });
}
