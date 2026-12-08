import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Викликає `refresh`, коли користувач повертається на екран, наприклад перемикає вкладки:
 * екрани вкладок не розмонтовуються, тож без цього дані лишаються такими, як при першому
 * відкритті. Перший показ пропускаємо — тоді запити й так щойно завантажилися.
 */
export function useRefreshOnFocus(refresh: () => void) {
  const refreshRef = useRef(refresh);
  const firstFocus = useRef(true);

  useEffect(() => {
    refreshRef.current = refresh;
  });

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refreshRef.current();
    }, []),
  );
}
