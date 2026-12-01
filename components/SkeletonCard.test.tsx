import { render, screen } from '@testing-library/react-native';
import { SkeletonCard } from './SkeletonCard';

describe('SkeletonCard', () => {
  it('renders the skeleton card', async () => {
    await render(<SkeletonCard />);

    expect(screen.getByTestId('skeleton-card')).toBeTruthy();
  });
});
