import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

export type MaxBudget = 'free' | 'under10' | 'under25' | 'any';
export type DefaultDistance = number;
export type ReminderLeadTime = '15 minutes before' | '1 hour before' | '1 day before';
export type VerificationType = 'student' | 'business' | null;
export type HostEventStatus = 'live' | 'upcoming' | 'past';
export type HostEventAge = 'All ages' | '18+' | '21+';

export type HostEvent = {
  id: string;
  title: string;
  category: string;
  additionalCategories: string[];
  perk: string;
  priceAmount: number;
  age: HostEventAge;
  dateLabel: string;
  time: string;
  venue: string;
  location: string;
  imageUri: string | null;
  description: string;
  status: HostEventStatus;
  mapViews: number;
  saves: number;
  directions: number;
  checkIns: number;
  checkInsEnabled: boolean;
};

export type AttendeeProfile = {
  name: string;
  bio: string;
  location: string;
  locationContext: string;
  avatarUri: string | null;
  interests: string[];
  maxBudget: MaxBudget;
  defaultDistanceMiles: DefaultDistance;
  autoAddSavedEvents: boolean;
  eventNotificationPreferences: EventNotificationPreferences;
};

export type HostProfile = {
  isVerified: boolean;
  verificationMode: 'none' | 'demo';
  verificationType: VerificationType;
  organizationName: string;
  hostedEventIds: string[];
};

export type EventNotificationPreferences = {
  savedEventRemindersEnabled: boolean;
  reminderLeadTime: ReminderLeadTime;
  eventChangeAlertsEnabled: boolean;
  liveRadarNearbyAlertsEnabled: boolean;
};

type UserRecord = {
  attendeeProfile: AttendeeProfile;
  hostProfile: HostProfile;
  hostedEvents: HostEvent[];
};

type ProfileContextValue = UserRecord & {
  userId: string | null;
  hostId: string | null;
  updateAttendeeProfile: (changes: Partial<AttendeeProfile>) => void;
  updateHostProfile: (changes: Partial<HostProfile>) => void;
  updateHostedEvents: (events: HostEvent[]) => void;
  updateEventNotificationPreferences: (changes: Partial<EventNotificationPreferences>) => void;
};

type ProfileProviderProps = PropsWithChildren<{
  userId?: string | null;
  hostId?: string | null;
}>;

export const MAX_BUDGET_OPTIONS: { value: MaxBudget; label: string }[] = [
  { value: 'free', label: 'Free only' },
  { value: 'under10', label: 'Under $10' },
  { value: 'under25', label: 'Under $25' },
  { value: 'any', label: 'Any' },
];

export const DEFAULT_DISTANCE_OPTIONS: { value: DefaultDistance; label: string }[] = [
  { value: 0.5, label: '0.5 mi' },
  { value: 2, label: '2 mi' },
  { value: 5, label: '5 mi' },
  { value: 25, label: 'All Ithaca' },
];

const INITIAL_USER: UserRecord = {
  attendeeProfile: {
    name: 'Faith Owino',
    bio: 'Exploring local culture, live music, and community pop-ups in Ithaca.',
    location: 'Ithaca, NY',
    locationContext: '',
    avatarUri: null,
    interests: ['Music', 'Arts', 'Community'],
    maxBudget: 'any',
    defaultDistanceMiles: 5,
    autoAddSavedEvents: false,
    eventNotificationPreferences: {
      savedEventRemindersEnabled: false,
      reminderLeadTime: '1 hour before',
      eventChangeAlertsEnabled: false,
      liveRadarNearbyAlertsEnabled: false,
    },
  },
  hostProfile: {
    isVerified: false,
    verificationMode: 'none',
    verificationType: null,
    organizationName: '',
    hostedEventIds: [],
  },
  hostedEvents: [],
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({
  children,
  userId = null,
  hostId = null,
}: ProfileProviderProps) {
  const [user, setUser] = useState(INITIAL_USER);
  const value = useMemo(
    () => ({
      ...user,
      userId,
      hostId,
      updateAttendeeProfile: (changes: Partial<AttendeeProfile>) =>
        setUser((currentUser) => ({
          ...currentUser,
          attendeeProfile: { ...currentUser.attendeeProfile, ...changes },
        })),
      updateHostProfile: (changes: Partial<HostProfile>) =>
        setUser((currentUser) => ({
          ...currentUser,
          hostProfile: { ...currentUser.hostProfile, ...changes },
        })),
      updateHostedEvents: (events: HostEvent[]) =>
        setUser((currentUser) => ({ ...currentUser, hostedEvents: events })),
      updateEventNotificationPreferences: (changes: Partial<EventNotificationPreferences>) =>
        setUser((currentUser) => ({
          ...currentUser,
          attendeeProfile: {
            ...currentUser.attendeeProfile,
            eventNotificationPreferences: {
              ...currentUser.attendeeProfile.eventNotificationPreferences,
              ...changes,
            },
          },
        })),
    }),
    [hostId, user, userId],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) throw new Error('useProfile must be used inside ProfileProvider');
  return context;
}

export function eventMatchesBudget(priceAmount: number, maxBudget: MaxBudget) {
  switch (maxBudget) {
    case 'free':
      return priceAmount === 0;
    case 'under10':
      return priceAmount < 10;
    case 'under25':
      return priceAmount < 25;
    case 'any':
      return true;
  }
}

export function prioritizeEventsByInterest<
  T extends { category: string; categories?: string[] },
>(
  events: readonly T[],
  interests: readonly string[],
) {
  const selectedInterests = new Set(interests);
  return [...events].sort((first, second) => {
    const firstMatches =
      selectedInterests.has(first.category) ||
      (first.categories?.some((category) => selectedInterests.has(category)) ?? false);
    const secondMatches =
      selectedInterests.has(second.category) ||
      (second.categories?.some((category) => selectedInterests.has(category)) ?? false);
    return Number(secondMatches) - Number(firstMatches);
  });
}
