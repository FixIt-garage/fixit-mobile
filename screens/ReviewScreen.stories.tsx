import { action } from 'storybook/actions';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Meta, StoryObj } from '@storybook/react-native';
import { ReviewView } from './ReviewScreen';

const meta = {
  title: 'Screens/13 Відгук і оцінка',
  component: ReviewView,
  args: {
    target: { kind: 'master', name: 'Андрій Мельник' },
    requestTitle: 'Пральна машина не зливає воду',
    onSubmit: action('submit'),
    onBack: action('back'),
  },
  decorators: [
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof ReviewView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sending: Story = {
  args: { sending: true },
};

export const AlreadyReviewed: Story = {
  args: { error: 'Відгук на цю заявку вже залишено.' },
};

export const ServiceCenter: Story = {
  args: { target: { kind: 'service_center', name: 'ТехноСервіс' } },
};

export const UnknownTarget: Story = {
  args: { target: undefined },
};
