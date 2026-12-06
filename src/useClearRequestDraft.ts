import { useCallback } from 'react';
import { useAuth } from './auth/AuthProvider';
import { clearRequestDraft } from './requestDraft';

/**
 * Видаляє чернетку «Що зламалося?» поточного акаунта.
 * Викликати лише після того, як заявку успішно створено (`POST /issues`):
 * якщо надсилання не вдалося, чернетка має лишитися, щоб людина не вводила все заново.
 */
export function useClearRequestDraft() {
  const { state } = useAuth();
  const userId = state.status === 'signedIn' ? state.user.id : null;

  return useCallback(
    () => (userId === null ? Promise.resolve() : clearRequestDraft(userId)),
    [userId],
  );
}
