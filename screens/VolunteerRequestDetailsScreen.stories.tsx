import { action } from 'storybook/actions';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Meta, StoryObj } from '@storybook/react-native';
import { MOCK_VOLUNTEER_REQUEST_DETAIL } from '../src/api/volunteer';
import { VolunteerRequestDetailsView } from './VolunteerRequestDetailsScreen';

const NOW = new Date(2026, 11, 1, 9, 0);

const meta = {
  title: 'Screens/17 Деталі волонтерського запиту',
  component: VolunteerRequestDetailsView,
  args: {
    title: MOCK_VOLUNTEER_REQUEST_DETAIL.title,
    request: MOCK_VOLUNTEER_REQUEST_DETAIL,
    now: NOW,
    onBack: action('back'),
    onRetry: action('retry'),
    onJoin: action('join'),
    onLeave: action('leave'),
  },
  decorators: [
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof VolunteerRequestDetailsView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Joining: Story = {
  args: { joining: true },
};

export const AlreadyJoined: Story = {
  args: { request: { ...MOCK_VOLUNTEER_REQUEST_DETAIL, isJoined: true, joined: 4 } },
};

export const Full: Story = {
  args: { request: { ...MOCK_VOLUNTEER_REQUEST_DETAIL, joined: 5 } },
};

export const ManyParticipants: Story = {
  args: {
    request: {
      ...MOCK_VOLUNTEER_REQUEST_DETAIL,
      joined: 8,
      needed: 10,
      participants: ['Іван', 'Олег', 'Тарас', 'Марія', 'Петро', 'Анна', 'Юрій', 'Ліна'].map(
        (firstName, index) => ({ id: index + 1, firstName, avatarUrl: null }),
      ),
    },
  },
};

export const JoinError: Story = {
  args: { actionError: 'Усі місця вже зайняті.' },
};

export const Loading: Story = {
  args: { request: undefined, loading: true },
};

export const LoadError: Story = {
  args: { request: undefined, loadError: true },
};
