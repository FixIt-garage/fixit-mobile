import * as AvatarStories from './components/Avatar.stories';
import * as CategoryChipStories from './components/CategoryChip.stories';
import * as ChipGroupStories from './components/ChipGroup.stories';
import * as InfoRowStories from './components/InfoRow.stories';
import * as MonoTagStories from './components/MonoTag.stories';
import * as NutRatingStories from './components/NutRating.stories';
import * as StatStories from './components/Stat.stories';
import * as StatusChipStories from './components/StatusChip.stories';
import * as VolunteerBadgeStories from './components/VolunteerBadge.stories';
import type { ComponentType } from 'react';
import { render } from '@testing-library/react-native';
import { composeStories, setProjectAnnotations } from '@storybook/react';
import * as preview from './.rnstorybook/preview';

import * as MasterHomeScreenStories from './screens/MasterHomeScreen.stories';
import * as MasterProfileSetupScreenStories from './screens/MasterProfileSetupScreen.stories';
import * as ClientHomeScreenStories from './screens/ClientHomeScreen.stories';
import * as MasterProfileScreenStories from './screens/MasterProfileScreen.stories';
import * as VolunteerCardStories from './components/VolunteerCard.stories';
import * as ProfileScreenStories from './screens/ProfileScreen.stories';
import * as ContactsCardStories from './components/ContactsCard.stories';
import * as ProfileCompletionCardStories from './components/ProfileCompletionCard.stories';
import * as HeroHeaderStories from './components/HeroHeader.stories';
import * as BottomSheetStories from './components/BottomSheet.stories';
import * as HeroCardStories from './components/HeroCard.stories';
import * as ProfileHeroStories from './components/ProfileHero.stories';
import * as ButtonStories from './components/Button.stories';
import * as IconButtonStories from './components/IconButton.stories';
import * as IconStories from './components/Icon/Icon.stories';
import * as LogoStories from './components/Logo/Logo.stories';
import * as InputStories from './components/Input.stories';
import * as ProgressBarStories from './components/ProgressBar.stories';
import * as SegmentedControlStories from './components/SegmentedControl.stories';
import * as SlideButtonStories from './components/SlideButton.stories';
import * as TextAreaStories from './components/TextArea.stories';
import * as ToggleStories from './components/Toggle.stories';
import * as RoleCardStories from './components/RoleCard.stories';
import * as TextStories from './components/Text.stories';
import * as ColorsStories from './src/theme/Colors.stories';
import * as GradientsStories from './src/theme/Gradients.stories';
import * as TypographyStories from './src/theme/Typography.stories';
import * as SpacingAndRadiusStories from './src/theme/SpacingAndRadius.stories';
import * as BackBarStories from './components/BackBar.stories';
import * as AppBarStories from './components/AppBar.stories';
import * as TabItemStories from './components/TabItem.stories';
import * as TabBarStories from './components/TabBar.stories';
import * as CardStories from './components/Card.stories';
import * as MasterCardStories from './components/MasterCard.stories';
import * as ServiceCardStories from './components/ServiceCard.stories';
import * as SkeletonCardStories from './components/SkeletonCard.stories';
import * as RequestCardStories from './components/RequestCard.stories';
import * as VolunteerRequestCardStories from './components/VolunteerRequestCard.stories';
import * as ReviewCardStories from './components/ReviewCard.stories';
import * as ErrorStateStories from './components/ErrorState.stories';
import * as OfflineScreenStories from './screens/OfflineScreen.stories';
import * as SearchResultsScreenStories from './screens/SearchResultsScreen.stories';
import * as ReviewScreenStories from './screens/ReviewScreen.stories';
import * as ReviewThanksScreenStories from './screens/ReviewThanksScreen.stories';
import * as VolunteerRequestDetailsScreenStories from './screens/VolunteerRequestDetailsScreen.stories';
import * as VolunteerJoinedScreenStories from './screens/VolunteerJoinedScreen.stories';

setProjectAnnotations(preview);

const storyFiles = {
  ReviewScreen: ReviewScreenStories,
  ReviewThanksScreen: ReviewThanksScreenStories,
  VolunteerRequestDetailsScreen: VolunteerRequestDetailsScreenStories,
  VolunteerJoinedScreen: VolunteerJoinedScreenStories,
  Button: ButtonStories,
  IconButton: IconButtonStories,
  Icon: IconStories,
  Logo: LogoStories,
  Input: InputStories,
  ProgressBar: ProgressBarStories,
  SegmentedControl: SegmentedControlStories,
  SlideButton: SlideButtonStories,
  TextArea: TextAreaStories,
  Toggle: ToggleStories,
  RoleCard: RoleCardStories,
  Text: TextStories,
  Colors: ColorsStories,
  Gradients: GradientsStories,
  Typography: TypographyStories,
  SpacingAndRadius: SpacingAndRadiusStories,
  BackBar: BackBarStories,
  AppBar: AppBarStories,
  TabItem: TabItemStories,
  TabBar: TabBarStories,
  Avatar: AvatarStories,
  CategoryChip: CategoryChipStories,
  ChipGroup: ChipGroupStories,
  InfoRow: InfoRowStories,
  MonoTag: MonoTagStories,
  NutRating: NutRatingStories,
  Stat: StatStories,
  StatusChip: StatusChipStories,
  VolunteerBadge: VolunteerBadgeStories,
  Card: CardStories,
  MasterCard: MasterCardStories,
  ServiceCard: ServiceCardStories,
  SkeletonCard: SkeletonCardStories,
  SearchResultsScreen: SearchResultsScreenStories,
  RequestCard: RequestCardStories,
  VolunteerRequestCard: VolunteerRequestCardStories,
  ReviewCard: ReviewCardStories,
  HeroHeader: HeroHeaderStories,
  BottomSheet: BottomSheetStories,
  HeroCard: HeroCardStories,
  ProfileHero: ProfileHeroStories,
  ProfileCompletionCard: ProfileCompletionCardStories,
  ContactsCard: ContactsCardStories,
  ProfileScreen: ProfileScreenStories,
  VolunteerCard: VolunteerCardStories,
  MasterProfileScreen: MasterProfileScreenStories,
  ClientHomeScreen: ClientHomeScreenStories,
  MasterProfileSetupScreen: MasterProfileSetupScreenStories,
  MasterHomeScreen: MasterHomeScreenStories,
  ErrorState: ErrorStateStories,
  OfflineScreen: OfflineScreenStories,
};

describe.each(Object.entries(storyFiles))('%s stories', (_name, storiesModule) => {
  const stories = Object.entries(composeStories(storiesModule)) as [string, ComponentType][];
  it.each(stories)('%s renders', async (_storyName, Story) => {
    await render(<Story />);
  });
});