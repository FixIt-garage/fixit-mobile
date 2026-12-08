import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { connectQueryFocusManager } from './queryFocus';

connectQueryFocusManager();

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});