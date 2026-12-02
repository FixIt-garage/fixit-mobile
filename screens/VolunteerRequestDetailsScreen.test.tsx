import type { ComponentProps, ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  MOCK_VOLUNTEER_REQUEST_DETAIL,
  useJoinVolunteerRequest,
  useLeaveVolunteerRequest,
  useVolunteerRequestDetail,
  type VolunteerRequestDetail,
} from '../src/api/volunteer';
import VolunteerRequestDetailsScreen, {
  VolunteerRequestDetailsView,
  neededText,
} from './VolunteerRequestDetailsScreen';
import VolunteerJoinedScreen, { VolunteerJoinedView, joinedSummary } from './VolunteerJoinedScreen';

jest.mock('../src/api/volunteer', () => ({
  ...jest.requireActual('../src/api/volunteer'),
  useVolunteerRequestDetail: jest.fn(),
  useJoinVolunteerRequest: jest.fn(),
  useLeaveVolunteerRequest: jest.fn(),
}));

const mockedUseDetail = jest.mocked(useVolunteerRequestDetail);
const mockedUseJoin = jest.mocked(useJoinVolunteerRequest);
const mockedUseLeave = jest.mocked(useLeaveVolunteerRequest);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const NOW = new Date(2026, 11, 1, 9, 0);

const REQUEST: VolunteerRequestDetail = {
  ...MOCK_VOLUNTEER_REQUEST_DETAIL,
  eventDate: new Date(2026, 11, 13, 10, 0),
};

function withSafeArea(children: ReactNode) {
  return <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>;
}

async function renderView(props: Partial<ComponentProps<typeof VolunteerRequestDetailsView>> = {}) {
  const handlers = { onJoin: jest.fn(), onLeave: jest.fn(), onBack: jest.fn(), onRetry: jest.fn() };
  await render(
    withSafeArea(
      <VolunteerRequestDetailsView
        title="Полагодити обігрівачі в притулку"
        request={REQUEST}
        now={NOW}
        {...handlers}
        {...props}
      />,
    ),
  );
  return handlers;
}

describe('neededText', () => {
  it('shows needed and joined people', () => {
    expect(neededText(3, 5)).toBe('Потрібно 5 майстрів · вже 3');
    expect(neededText(1, 2)).toBe('Потрібно 2 майстри · вже 1');
    expect(neededText(4, null)).toBe('Вже долучились: 4');
  });
});

describe('VolunteerRequestDetailsView', () => {
  it('shows the request details and participants', async () => {
    await renderView();

    expect(screen.getByText('Полагодити обігрівачі в притулку')).toBeTruthy();
    expect(screen.getByText('БФ «Тепла хата»')).toBeTruthy();
    expect(screen.getByText('Неділя, 13 грудня, 10:00')).toBeTruthy();
    expect(screen.getByText('Львів, вул. Хуторівка, 4 (Сихів)')).toBeTruthy();
    expect(screen.getByText('Потрібно 5 майстрів · вже 3')).toBeTruthy();
    expect(screen.getByText('Вже долучились')).toBeTruthy();
    expect(screen.getByLabelText('Долучились: 3')).toBeTruthy();
  });

  it('counts everyone who joined, not only the returned avatars', async () => {
    const participants = Array.from({ length: 10 }, (_, index) => ({
      id: index + 1,
      firstName: `Майстер${index + 1}`,
      avatarUrl: null,
    }));
    await renderView({ request: { ...REQUEST, joined: 12, needed: 15, participants } });

    expect(screen.getByText('+7')).toBeTruthy();
    expect(screen.getByLabelText('Долучились: 12')).toBeTruthy();
  });

  it('joins an open request', async () => {
    const { onJoin } = await renderView();

    await fireEvent.press(screen.getByRole('button', { name: 'Долучитися' }));

    expect(onJoin).toHaveBeenCalledTimes(1);
  });

  it('disables joining when the request is full', async () => {
    const { onJoin } = await renderView({ request: { ...REQUEST, joined: 5, needed: 5 } });
    const button = screen.getByRole('button', { name: 'Місць немає' });

    expect(button.props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(button);
    expect(onJoin).not.toHaveBeenCalled();
  });

  it('disables joining when the event is over', async () => {
    await renderView({ request: { ...REQUEST, eventDate: new Date(2026, 10, 20, 10, 0) } });

    expect(
      screen.getByRole('button', { name: 'Набір завершено' }).props.accessibilityState.disabled,
    ).toBe(true);
  });

  it('offers to leave when already joined', async () => {
    const { onJoin, onLeave } = await renderView({ request: { ...REQUEST, isJoined: true } });

    expect(screen.queryByRole('button', { name: 'Долучитися' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Скасувати участь' }));

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onJoin).not.toHaveBeenCalled();
  });

  it('shows the join error', async () => {
    await renderView({ actionError: 'Усі місця вже зайняті.' });

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Усі місця вже зайняті.')).toBeTruthy();
  });

  it('lets retry when the request failed to load', async () => {
    const { onRetry } = await renderView({ request: undefined, loadError: true });

    await fireEvent.press(screen.getByRole('button', { name: 'Спробувати ще раз' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('VolunteerRequestDetailsScreen', () => {
  it('opens the confirmation after joining', async () => {
    const joined = { ...REQUEST, isJoined: true, joined: 4 };
    const mutate = jest.fn((_input, options) => options.onSuccess(joined));
    mockedUseDetail.mockReturnValue({
      data: REQUEST,
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useVolunteerRequestDetail>);
    mockedUseJoin.mockReturnValue({
      mutate,
      reset: jest.fn(),
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useJoinVolunteerRequest>);
    mockedUseLeave.mockReturnValue({
      mutate: jest.fn(),
      reset: jest.fn(),
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useLeaveVolunteerRequest>);
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };

    await render(
      withSafeArea(
        <VolunteerRequestDetailsScreen
          navigation={navigation as never}
          route={
            {
              key: 'VolunteerRequestDetails',
              name: 'VolunteerRequestDetails',
              params: { requestId: 7, title: 'Полагодити обігрівачі в притулку' },
            } as never
          }
        />,
      ),
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Долучитися' }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith('VolunteerJoined', {
      eventDate: REQUEST.eventDate?.toISOString(),
      address: 'вул. Хуторівка, 4',
    });
  });
});

describe('VolunteerJoined', () => {
  it('builds the summary from the date and address', () => {
    expect(joinedSummary(new Date(2026, 11, 13, 10, 0), 'вул. Хуторівка, 4')).toBe(
      'Неділя, 13 грудня, 10:00 · вул. Хуторівка, 4.',
    );
    expect(joinedSummary(null, 'вул. Хуторівка, 4')).toBe('вул. Хуторівка, 4.');
    expect(joinedSummary(null, '')).toBe('');
  });

  it('shows the confirmation', async () => {
    await render(
      withSafeArea(
        <VolunteerJoinedView
          eventDate={new Date(2026, 11, 13, 10, 0)}
          address="вул. Хуторівка, 4"
          onDone={jest.fn()}
        />,
      ),
    );

    expect(screen.getByText('Ви в команді!')).toBeTruthy();
    expect(screen.getByText('Неділя, 13 грудня, 10:00 · вул. Хуторівка, 4.')).toBeTruthy();
    expect(screen.getByText('Організація звʼяжеться з вами напередодні.')).toBeTruthy();
  });

  it('goes back home', async () => {
    const navigation = { popTo: jest.fn() };

    await render(
      withSafeArea(
        <VolunteerJoinedScreen
          navigation={navigation as never}
          route={
            {
              key: 'VolunteerJoined',
              name: 'VolunteerJoined',
              params: { eventDate: null, address: 'вул. Хуторівка, 4' },
            } as never
          }
        />,
      ),
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Чудово' }));

    expect(navigation.popTo).toHaveBeenCalledWith('Tabs', { screen: 'home' });
  });
});
