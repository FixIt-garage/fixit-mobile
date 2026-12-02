import { ApiError } from '../../api/client';
import { buildReviewBody, reviewErrorMessage } from './reviews';

describe('buildReviewBody', () => {
  it('keeps the rating and tags and trims the comment', () => {
    expect(
      buildReviewBody({ rating: 5, tags: ['Вчасно', 'Чесна ціна'], comment: '  Дуже швидко  ' }),
    ).toEqual({ rating: 5, tags: ['Вчасно', 'Чесна ціна'], comment: 'Дуже швидко' });
  });

  it('sends no comment when it is empty', () => {
    expect(buildReviewBody({ rating: 3, tags: [], comment: '   ' })).toEqual({
      rating: 3,
      tags: [],
      comment: null,
    });
  });
});

describe('reviewErrorMessage', () => {
  it('explains a repeated review', () => {
    expect(reviewErrorMessage(new ApiError(409, { detail: '1024' }))).toBe(
      'Відгук на цю заявку вже залишено.',
    );
  });

  it('explains a review for an unfinished request', () => {
    expect(
      reviewErrorMessage(new ApiError(409, { detail: 'Only completed issues can be reviewed' })),
    ).toBe('Відгук можна залишити лише для виконаної заявки.');
  });

  it('does not call a missing review target a duplicate', () => {
    expect(
      reviewErrorMessage(new ApiError(409, { detail: 'The issue has no review target' })),
    ).toBe('Не вдалося визначити, кому залишити відгук. Спробуйте пізніше.');
    expect(
      reviewErrorMessage(new ApiError(409, { detail: 'The original review target is unknown' })),
    ).toBe('Не вдалося визначити, кому залишити відгук. Спробуйте пізніше.');
  });

  it('uses the general message for an unknown 409', () => {
    expect(reviewErrorMessage(new ApiError(409, { detail: 'Something else' }))).toBe(
      'Не вдалося надіслати відгук. Спробуйте ще раз.',
    );
    expect(reviewErrorMessage(new ApiError(409, null))).toBe(
      'Не вдалося надіслати відгук. Спробуйте ще раз.',
    );
  });

  it('falls back to a general message', () => {
    expect(reviewErrorMessage(new Error('offline'))).toBe(
      'Не вдалося надіслати відгук. Спробуйте ще раз.',
    );
  });
});
