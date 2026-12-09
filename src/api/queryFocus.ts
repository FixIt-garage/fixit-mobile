import { AppState, Platform } from 'react-native';
import { focusManager } from '@tanstack/react-query';

/**
 * Передає TanStack Query, чи застосунок на екрані. У React Native немає подій вікна, тож без
 * цього запити не оновлюються, коли користувач повертається в застосунок з фону.
 * У вебі TanStack Query сам стежить за видимістю вкладки.
 */
export function connectQueryFocusManager() {
  if (Platform.OS === 'web') {
    return;
  }
  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (status) => {
      handleFocus(status === 'active');
    });
    return () => subscription.remove();
  });
}
