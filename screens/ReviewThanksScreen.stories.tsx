import { action } from 'storybook/actions';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Meta, StoryObj } from '@storybook/react-native';
import { ReviewThanksView } from './ReviewThanksScreen';

const meta = {
  title: 'Screens/14 Дякуємо за відгук',
  component: ReviewThanksView,
  args: {
    onRequests: action('requests'),
  },
  decorators: [
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof ReviewThanksView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
