import type { NavigatorScreenParams } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import MasterProfileSetupScreen from '../screens/MasterProfileSetupScreen';
import SearchResultsScreen from '../screens/SearchResultsScreen';
import LoginScreen from '../screens/LoginScreen';
import MasterProfileScreen from '../screens/MasterProfileScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SignUpScreen from '../screens/SignUpScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import ServiceCenterProfileScreen from '../screens/ServiceCenterProfileScreen';
import CreateServiceCenterRequestScreen from '../screens/CreateServiceCenterRequestScreen';
import WhoAreYouScreen from '../screens/WhoAreYouScreen';
import RequestDetailsPlaceholderScreen from '../screens/RequestDetailsPlaceholderScreen';
import ReviewScreen from '../screens/ReviewScreen';
import ReviewThanksScreen from '../screens/ReviewThanksScreen';
import VolunteerJoinedScreen from '../screens/VolunteerJoinedScreen';
import VolunteerRequestDetailsScreen from '../screens/VolunteerRequestDetailsScreen';
import VolunteerRequestsScreen from '../screens/VolunteerRequestsScreen';
import {
  HomeTabScreen,
  RequestsTabScreen,
} from '../screens/MainTabScreens';
import { useAuth } from '../src/auth/AuthProvider';
import type { ReviewTarget } from '../src/api/reviews';
import type { IssueDraft } from '../src/issueDraft';
import type { MainTabKey } from '../src/mainTabs';
import type { Role } from '../src/roles';
import { NavigationTabBar } from './NavigationTabBar';

export type RootStackParamList = {
  Welcome: undefined;
  WhoAreYou: undefined;
  SignUp: { role: Role };
  Login: undefined;
  MainTabs: undefined;
};

export type MainTabParamList = Record<MainTabKey, undefined>;

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<MainTabParamList> | undefined;
  MasterProfile: { masterId: number; draft?: IssueDraft };
  ServiceCenterProfile: { serviceCenterId: number; draftDescription?: string };
  SearchResults: { city: string; categoryId: number; description: string };
  CreateServiceCenterRequest: {
    serviceCenterId: number;
    description?: string;
  };
  MasterProfileSetup: undefined;
  RequestDetails: { issueId: number; title: string };
  Review: { issueId: number; title: string; target?: ReviewTarget };
  ReviewThanks: undefined;
  VolunteerRequests: undefined;
  VolunteerRequestDetails: { requestId: number; title: string };
  VolunteerJoined: { eventDate: string | null; address: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function AuthStack() {
  return (
    <Stack.Navigator initialRouteName="Welcome">
      <Stack.Screen
        name="Welcome"
        component={WelcomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="WhoAreYou"
        component={WhoAreYouScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="SignUp"
        component={SignUpScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="home"
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <NavigationTabBar {...props} />}
    >
      <Tab.Screen name="home" component={HomeTabScreen} />
      <Tab.Screen name="requests" component={RequestsTabScreen} />
      <Tab.Screen name="profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function SignedInStack() {
  return (
    <MainStack.Navigator screenOptions={{ headerShown: false }}>
      <MainStack.Screen name="Tabs" component={MainTabs} />
      <MainStack.Screen name="MasterProfile" component={MasterProfileScreen} />
      <MainStack.Screen
        name="CreateServiceCenterRequest"
        component={CreateServiceCenterRequestScreen}
      />
      <MainStack.Screen name="SearchResults" component={SearchResultsScreen} />
      <MainStack.Screen
        name="MasterProfileSetup"
        component={MasterProfileSetupScreen}
      />
      <MainStack.Screen
        name="ServiceCenterProfile"
        component={ServiceCenterProfileScreen}
      />
      <MainStack.Screen
        name="RequestDetails"
        component={RequestDetailsPlaceholderScreen}
      />
      <MainStack.Screen name="Review" component={ReviewScreen} />
      <MainStack.Screen
        name="ReviewThanks"
        component={ReviewThanksScreen}
        options={{ gestureEnabled: false }}
      />
      <MainStack.Screen
        name="VolunteerRequests"
        component={VolunteerRequestsScreen}
      />
      <MainStack.Screen
        name="VolunteerRequestDetails"
        component={VolunteerRequestDetailsScreen}
      />
      <MainStack.Screen
        name="VolunteerJoined"
        component={VolunteerJoinedScreen}
        options={{ gestureEnabled: false }}
      />
    </MainStack.Navigator>
  );
}

export default function AppNavigator() {
  const { state } = useAuth();

  // `offline`: сесію ще не перевірено (App показує екран 22), тож не відкриваємо вхід
  if (state.status === 'loading' || state.status === 'offline') {
    return null;
  }

  if (state.status === 'signedIn') {
    return <SignedInStack />;
  }

  return <AuthStack />;
}
