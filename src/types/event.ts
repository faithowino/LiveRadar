import type { ImageSourcePropType } from 'react-native';

export type Event = {
  id: string;
  name: string;
  category: string;
  categories?: string[];
  location: string;
  date: string;
  time: string;
  about: string;
  moreInfo: string;
  price: 'Free' | 'Paid';
  priceAmount: number;
  age: 'All ages' | '18+' | '21+';
  status?: 'live' | 'upcoming' | 'past';
  perk: string;
  imageSource: ImageSourcePropType;
  coordinates: {
    latitude: number;
    longitude: number;
  };
};
