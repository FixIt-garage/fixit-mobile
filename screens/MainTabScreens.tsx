import { Button } from '../components/Button';
import { useAuth } from '../src/auth/AuthProvider';
import TabPlaceholderScreen from './TabPlaceholderScreen';
import ClientHomeScreen from './ClientHomeScreen';
import MasterHomeScreen from './MasterHomeScreen';
import MasterRequestsScreen from './MasterRequestsScreen';
import RequestsScreen from './RequestsScreen';

export function HomeTabScreen() {
  const { state } = useAuth();
  const role = state.status === 'signedIn' ? state.user.role : null;

  if (role === 'client') {
    return <ClientHomeScreen />;
  }

  if (role === 'master') {
    return <MasterHomeScreen />;
  }

  return <TabPlaceholderScreen title="Головний екран" />;
}

export function RequestsTabScreen() {
  const { state } = useAuth();
  const role = state.status === 'signedIn' ? state.user.role : null;

  if (role === 'client') {
    return <RequestsScreen />;
  }

  if (role === 'master') {
    return <MasterRequestsScreen />;
  }

  return <TabPlaceholderScreen title="Мої заявки" />;
}

export function ProfileTabScreen() {
  const { signOut } = useAuth();

  return (
    <TabPlaceholderScreen title="Мій профіль">
      <Button
        label="Вийти"
        variant="secondary"
        onPress={() => void signOut()}
      />
    </TabPlaceholderScreen>
  );
}