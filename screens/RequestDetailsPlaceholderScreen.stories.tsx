import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { action } from 'storybook/actions';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';

import RequestDetailsPlaceholderScreen from './RequestDetailsPlaceholderScreen';
import { setMockMode } from '../src/api/mock';

type ScreenProps = ComponentProps<typeof RequestDetailsPlaceholderScreen>;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const navigation = {
  goBack: action('goBack'),
  navigate: action('navigate'),
} as unknown as ScreenProps['navigation'];

const meta: Meta<typeof RequestDetailsPlaceholderScreen> = {
  title: 'Screens/Request Details',
  component: RequestDetailsPlaceholderScreen,
  decorators: [
    (Story) => {
      setMockMode(true);

      return (
        <SafeAreaProvider>
          <NavigationContainer>
            <QueryClientProvider client={queryClient}>
              <Story />
            </QueryClientProvider>
          </NavigationContainer>
        </SafeAreaProvider>
      );
    },
  ],
};

export default meta;

type Story = StoryObj<typeof RequestDetailsPlaceholderScreen>;

export const Default: Story = {
  args: {
    navigation,
    route: {
      key: 'RequestDetails-2',
      name: 'RequestDetails',
      params: {
        issueId: 2,
        title: 'Не працюють розетки на кухні',
      },
    },
  },
};


export const Completed: Story = {
  args: {
    navigation,
    onRatePress: action('Navigate to Feedback'),
    route: {
      key: 'RequestDetails-1-completed',
      name: 'RequestDetails',
      params: {
        issueId: 1,
        title: 'Пральна машина не зливає воду',
      },
    },
  },
};
