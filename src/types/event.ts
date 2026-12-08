import type { ImageSourcePropType } from 'react-native';

export type Event = {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  categorySlugs?: string[];
  venueName?: string;
  venueAddress?: string;
  location: string;
  date: string;
  time: string;
  about: string;
  moreInfo?: string;
  price: 'Free' | 'Paid';
  priceAmount: number;
  currency?: string;
  age: 'All ages' | '18+' | '21+';
  status?: 'live' | 'upcoming' | 'past';
  perk: string;
  imageSource: ImageSourcePropType;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  hostId?: string;
  hostName?: string | null;
  hostType?: string | null;
  hostVerificationStatus?: string | null;
  startsAt?: string;
  endsAt?: string;
  timezone?: string;
  mapViewsCount?: number;
  directionsClicksCount?: number;
};

export function formatEventPrice(event: Pick<Event, 'priceAmount' | 'currency'>) {
  if (event.priceAmount <= 0) return 'Free';

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: event.currency ?? 'USD',
    maximumFractionDigits: 2,
  }).format(event.priceAmount);
}
