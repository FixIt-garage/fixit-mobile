import { action } from 'storybook/actions';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Meta, StoryObj } from '@storybook/react-native';
import { VolunteerJoinedView } from './VolunteerJoinedScreen';

const meta = {
  title: 'Screens/18 Ви долучились',
  component: VolunteerJoinedView,
  args: {
    eventDate: new Date(2026, 11, 13, 10, 0),
    address: 'вул. Хуторівка, 4',
    onDone: action('done'),
  },
  decorators: [
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof VolunteerJoinedView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutDate: Story = {
  args: { eventDate: null },
};
