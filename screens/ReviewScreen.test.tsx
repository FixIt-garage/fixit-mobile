import type { ComponentProps, ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useCreateReview } from '../src/api/reviews';
import ReviewScreen, { ReviewView, ratingLabel, reviewQuestion } from './ReviewScreen';
import ReviewThanksScreen, { ReviewThanksView } from './ReviewThanksScreen';

jest.mock('../src/api/reviews', () => ({
  ...jest.requireActual('../src/api/reviews'),
  useCreateReview: jest.fn(),
}));

const mockedUseCreateReview = jest.mocked(useCreateReview);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function withSafeArea(children: ReactNode) {
  return <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>;
}

async function renderView(props: Partial<ComponentProps<typeof ReviewView>> = {}) {
  const onSubmit = jest.fn();
  await render(
    withSafeArea(
      <ReviewView
        target={{ kind: 'master', name: 'Андрій Мельник' }}
        requestTitle="Пральна машина не зливає воду"
        onSubmit={onSubmit}
        onBack={jest.fn()}
        {...props}
      />,
    ),
  );
  return onSubmit;
}

describe('review texts', () => {
  it('asks about the real review target', () => {
    expect(reviewQuestion({ kind: 'master', name: 'Андрій Мельник' })).toBe(
      'Як попрацював Андрій?',
    );
    expect(reviewQuestion({ kind: 'service_center', name: 'ТехноСервіс' })).toBe(
      'Як вам сервіс «ТехноСервіс»?',
    );
    expect(reviewQuestion(undefined)).toBe('Як вам робота?');
  });

  it('describes the rating', () => {
    expect(ratingLabel(0)).toBe('Оберіть оцінку');
    expect(ratingLabel(4)).toBe('4 з 5 · добре');
    expect(ratingLabel(5)).toBe('5 з 5 · чудово');
  });
});

describe('ReviewView', () => {
  it('shows the master and the request', async () => {
    await renderView();

    expect(screen.getByText('Як попрацював Андрій?')).toBeTruthy();
    expect(screen.getByText('Пральна машина не зливає воду')).toBeTruthy();
  });

  it('keeps sending disabled until a rating is set', async () => {
    const onSubmit = await renderView();
    const button = () => screen.getByRole('button', { name: 'Надіслати відгук' });

    expect(button().props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(button());
    expect(onSubmit).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('nut-rating-4'));

    expect(screen.getByText('4 з 5 · добре')).toBeTruthy();
    expect(button().props.accessibilityState.disabled).toBe(false);
  });

  it('sends the rating, tags and comment', async () => {
    const onSubmit = await renderView();

    await fireEvent.press(screen.getByTestId('nut-rating-5'));
    await fireEvent.press(screen.getByText('Вчасно'));
    await fireEvent.press(screen.getByText('Чесна ціна'));
    await fireEvent.changeText(
      screen.getByPlaceholderText('Що сподобалось, що можна покращити?'),
      'Дуже швидко',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Надіслати відгук' }));

    expect(onSubmit).toHaveBeenCalledWith({
      rating: 5,
      tags: ['Вчасно', 'Чесна ціна'],
      comment: 'Дуже швидко',
    });
  });

  it('shows an error', async () => {
    await renderView({ error: 'Відгук на цю заявку вже залишено.' });

    expect(screen.getByText('Відгук на цю заявку вже залишено.')).toBeTruthy();
  });
});

describe('ReviewScreen', () => {
  it('opens the thank-you screen after a successful review', async () => {
    const mutate = jest.fn((_input, options) => options.onSuccess());
    mockedUseCreateReview.mockReturnValue({
      mutate,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useCreateReview>);
    const navigation = { replace: jest.fn(), goBack: jest.fn() };

    await render(
      withSafeArea(
        <ReviewScreen
          navigation={navigation as never}
          route={
            {
              key: 'Review',
              name: 'Review',
              params: {
                issueId: 1024,
                title: 'Тече кран',
                target: { kind: 'master', name: 'Андрій Мельник' },
              },
            } as never
          }
        />,
      ),
    );

    await fireEvent.press(screen.getByTestId('nut-rating-4'));
    await fireEvent.press(screen.getByRole('button', { name: 'Надіслати відгук' }));

    expect(mutate).toHaveBeenCalledWith(
      { rating: 4, tags: [], comment: '' },
      expect.any(Object),
    );
    expect(navigation.replace).toHaveBeenCalledWith('ReviewThanks');
  });
});

describe('ReviewThanksView', () => {
  it('thanks the client and goes back to requests', async () => {
    const onRequests = jest.fn();
    await render(withSafeArea(<ReviewThanksView onRequests={onRequests} />));

    expect(screen.getByText('Дякуємо за відгук!')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'До заявок' }));
    expect(onRequests).toHaveBeenCalled();
  });
});

describe('ReviewThanksScreen', () => {
  it('opens the requests tab', async () => {
    const navigation = { popTo: jest.fn() };

    await render(
      withSafeArea(
        <ReviewThanksScreen
          navigation={navigation as never}
          route={{ key: 'ReviewThanks', name: 'ReviewThanks' } as never}
        />,
      ),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'До заявок' }));

    expect(navigation.popTo).toHaveBeenCalledWith('Tabs', { screen: 'requests' });
  });
});
