import { AppState, type AppStateStatus } from 'react-native';
import { focusManager } from '@tanstack/react-query';
import { connectQueryFocusManager } from './queryFocus';

describe('connectQueryFocusManager', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    focusManager.setFocused(undefined);
  });

  it('tells TanStack Query when the app goes to the background and comes back', () => {
    const listeners: ((status: AppStateStatus) => void)[] = [];
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener as (status: AppStateStatus) => void);
      return { remove } as ReturnType<typeof AppState.addEventListener>;
    });

    connectQueryFocusManager();
    expect(listeners).toHaveLength(1);

    listeners[0]('background');
    expect(focusManager.isFocused()).toBe(false);

    // Повернення з фону: активні запити з застарілими даними оновлюються.
    listeners[0]('active');
    expect(focusManager.isFocused()).toBe(true);
  });
});
