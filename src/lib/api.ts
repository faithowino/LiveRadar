import type { ImageSourcePropType } from 'react-native';

import type { Event } from '../types/event';

export type ApiCategory = {
  id: number;
  slug: string;
  label: string;
};

export type CreateEventRequest = {
  hostId: string;
  title: string;
  description: string;
  perk: string;
  priceCents: number;
  currency: string;
  ageRestriction: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venueName: string;
  address: string;
  latitude: number;
  longitude: number;
  posterKey: string | null;
  categorySlugs: string[];
};

export type EventMetricType = 'map_view' | 'directions_click';

export type SavedEventRecord = {
  event_id: string;
  saved_at: string;
};

export type ApiUserProfile = {
  profile: Record<string, unknown>;
  preferences: Record<string, unknown>;
  host: Record<string, unknown> | null;
  interests: string[];
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const FALLBACK_EVENT_IMAGE: ImageSourcePropType = require('../../assets/images/Bar.png');

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessageFromBody(body: unknown, fallback: string) {
  if (!isRecord(body)) return fallback;
  if (typeof body.message === 'string' && body.message.trim()) return body.message;
  if (typeof body.error === 'string' && body.error.trim()) return body.error;
  return fallback;
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  if (!API_BASE_URL) {
    throw new ApiError('EXPO_PUBLIC_API_URL is not configured.');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const responseText = await response.text();
  let body: unknown = null;

  if (responseText) {
    try {
      body = JSON.parse(responseText) as unknown;
    } catch {
      if (response.ok) {
        throw new ApiError('The API returned an invalid JSON response.', response.status);
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(
      errorMessageFromBody(body, `API request failed with status ${response.status}.`),
      response.status,
    );
  }

  return body;
}

function requiredString(record: JsonRecord, key: string) {
  const value = record[key];
  if (typeof value !== 'string') {
    throw new ApiError(`The API response is missing a valid "${key}" value.`);
  }
  return value;
}

function nullableString(record: JsonRecord, key: string) {
  const value = record[key];
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') {
    throw new ApiError(`The API response contains an invalid "${key}" value.`);
  }
  return value;
}

function numericValue(record: JsonRecord, key: string) {
  const value = record[key];
  const numberValue = typeof value === 'number' ? value : Number(value);
  if (value === null || value === undefined || !Number.isFinite(numberValue)) {
    throw new ApiError(`The API response is missing a valid "${key}" value.`);
  }
  return numberValue;
}

function optionalNumericValue(record: JsonRecord, key: string) {
  const value = record[key];
  if (value === null || value === undefined) return 0;
  const numberValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numberValue)) {
    throw new ApiError(`The API response contains an invalid "${key}" value.`);
  }
  return numberValue;
}

function identifierValue(record: JsonRecord, key: string) {
  const value = record[key];
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  throw new ApiError(`The API response is missing a valid "${key}" value.`);
}

function nullableIdentifierValue(record: JsonRecord, key: string) {
  const value = record[key];
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  throw new ApiError(`The API response contains an invalid "${key}" value.`);
}

function parseCategory(value: unknown): ApiCategory {
  if (!isRecord(value)) throw new ApiError('The categories API returned an invalid category.');
  return {
    id: numericValue(value, 'id'),
    slug: requiredString(value, 'slug'),
    label: requiredString(value, 'label'),
  };
}

function formatDateTime(value: string, timezone: string, options: Intl.DateTimeFormatOptions) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new ApiError(`The API returned an invalid event date "${value}".`);
  }

  try {
    return new Intl.DateTimeFormat('en-US', { ...options, timeZone: timezone }).format(date);
  } catch {
    throw new ApiError(`The API returned an invalid event timezone "${timezone}".`);
  }
}

function parseAgeRestriction(value: string | null): Event['age'] {
  const normalized = value?.trim().toLowerCase().replace(/[_-]/g, ' ');
  if (!normalized || normalized === 'all ages' || normalized === 'all' || normalized === 'none') {
    return 'All ages';
  }
  if (normalized === '18+' || normalized === '18 plus') return '18+';
  if (normalized === '21+' || normalized === '21 plus') return '21+';
  throw new ApiError(`The API returned an unsupported age restriction "${value}".`);
}

function parseEventStatus(
  value: string,
  startsAt?: string,
  endsAt?: string,
): NonNullable<Event['status']> {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'live' || normalized === 'upcoming' || normalized === 'past') {
    return normalized;
  }
  if (normalized === 'ended' || normalized === 'completed' || normalized === 'archived') {
    return 'past';
  }
  if (normalized === 'published' || normalized === 'scheduled' || normalized === 'active') {
    const now = Date.now();
    const startMs = startsAt ? new Date(startsAt).getTime() : NaN;
    const endMs = endsAt ? new Date(endsAt).getTime() : NaN;
    if (Number.isFinite(endMs) && endMs < now) return 'past';
    if (Number.isFinite(startMs) && startMs <= now && (!Number.isFinite(endMs) || endMs >= now)) {
      return 'live';
    }
    return 'upcoming';
  }
  throw new ApiError(`The API returned an unsupported event status "${value}".`);
}

function humanizeSlug(slug: string) {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function mapApiEvent(value: unknown, categories: readonly ApiCategory[] = []): Event {
  if (!isRecord(value)) throw new ApiError('The events API returned an invalid event.');

  const categorySlugsValue = value.categories;
  if (
    categorySlugsValue !== null &&
    categorySlugsValue !== undefined &&
    !Array.isArray(categorySlugsValue)
  ) {
    throw new ApiError('The events API returned invalid event categories.');
  }

  const categoryLabelsBySlug = new Map(categories.map((category) => [category.slug, category.label]));
  const categorySlugs = Array.isArray(categorySlugsValue)
    ? categorySlugsValue.filter((slug): slug is string => typeof slug === 'string' && slug.trim().length > 0)
    : [];
  const categoryLabels = categorySlugs.map(
    (slug) => categoryLabelsBySlug.get(slug) ?? humanizeSlug(slug),
  );
  const startsAt = requiredString(value, 'starts_at');
  const endsAt = requiredString(value, 'ends_at');
  const timezone = nullableString(value, 'timezone') ?? 'America/New_York';
  const venueName = nullableString(value, 'venue_name')?.trim() || undefined;
  const venueAddress = nullableString(value, 'address')?.trim() || undefined;
  const description = nullableString(value, 'description') ?? '';
  const perk = nullableString(value, 'perk') ?? '';
  const posterKey = nullableString(value, 'poster_key');
  const priceCents = numericValue(value, 'price_cents');
  const currency = (nullableString(value, 'currency') ?? 'USD').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new ApiError('The API returned an invalid event currency.');
  }

  return {
    id: identifierValue(value, 'id'),
    hostId: nullableIdentifierValue(value, 'host_id') ?? undefined,
    name: requiredString(value, 'title'),
    category: categoryLabels[0] ?? 'Uncategorized',
    categories: categoryLabels,
    categorySlugs,
    venueName,
    venueAddress,
    location: [venueName, venueAddress].filter((part): part is string => Boolean(part)).join(', '),
    date: formatDateTime(startsAt, timezone, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }),
    time: `${formatDateTime(startsAt, timezone, {
      hour: 'numeric',
      minute: '2-digit',
    })} - ${formatDateTime(endsAt, timezone, {
      hour: 'numeric',
      minute: '2-digit',
    })}`,
    about: description,
    price: priceCents === 0 ? 'Free' : 'Paid',
    priceAmount: priceCents / 100,
    currency,
    age: parseAgeRestriction(nullableString(value, 'age_restriction')),
    status: parseEventStatus(requiredString(value, 'status'), startsAt, endsAt),
    perk,
    imageSource: posterKey ? { uri: posterKey } : FALLBACK_EVENT_IMAGE,
    coordinates: {
      latitude: numericValue(value, 'latitude'),
      longitude: numericValue(value, 'longitude'),
    },
    hostName: nullableString(value, 'host_name'),
    hostType: nullableString(value, 'host_type'),
    hostVerificationStatus: nullableString(value, 'host_verification_status'),
    startsAt,
    endsAt,
    timezone,
    mapViewsCount: optionalNumericValue(value, 'map_views_count'),
    directionsClicksCount: optionalNumericValue(value, 'directions_clicks_count'),
  };
}

function parseArray(value: unknown, description: string): unknown[] {
  if (!Array.isArray(value)) throw new ApiError(`The ${description} API returned an invalid response.`);
  return value;
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  return parseArray(await request('/api/categories'), 'categories').map(parseCategory);
}

export async function fetchEvents(categories: readonly ApiCategory[] = []): Promise<Event[]> {
  return parseArray(await request('/api/events'), 'events').map((event) =>
    mapApiEvent(event, categories),
  );
}

export async function createEvent(
  payload: CreateEventRequest,
  categories: readonly ApiCategory[] = [],
): Promise<Event> {
  const response = await request('/api/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const eventValue = isRecord(response) && 'event' in response ? response.event : response;
  return mapApiEvent(eventValue, categories);
}

export async function recordEventMetric(eventId: string, type: EventMetricType): Promise<void> {
  await request(`/api/events/${encodeURIComponent(eventId)}/metrics`, {
    method: 'POST',
    body: JSON.stringify({ type }),
  });
}

export async function fetchSavedEvents(userId: string): Promise<SavedEventRecord[]> {
  const response = parseArray(
    await request(`/api/users/${encodeURIComponent(userId)}/saved-events`),
    'saved events',
  );
  return response.map((value) => {
    if (!isRecord(value)) throw new ApiError('The saved events API returned an invalid record.');
    return {
      event_id: identifierValue(value, 'event_id'),
      saved_at: requiredString(value, 'saved_at'),
    };
  });
}

export async function saveEvent(userId: string, eventId: string): Promise<void> {
  await request(`/api/users/${encodeURIComponent(userId)}/saved-events`, {
    method: 'POST',
    body: JSON.stringify({ eventId }),
  });
}

export async function unsaveEvent(userId: string, eventId: string): Promise<void> {
  await request(
    `/api/users/${encodeURIComponent(userId)}/saved-events/${encodeURIComponent(eventId)}`,
    { method: 'DELETE' },
  );
}

export async function fetchUserProfile(userId: string): Promise<ApiUserProfile> {
  const response = await request(`/api/users/${encodeURIComponent(userId)}/profile`);
  if (!isRecord(response)) throw new ApiError('The profile API returned an invalid response.');

  const profile = response.profile;
  const preferences = response.preferences;
  const host = response.host;
  const interests = response.interests;
  if (!isRecord(profile) || !isRecord(preferences) || (host !== null && !isRecord(host))) {
    throw new ApiError('The profile API returned invalid profile sections.');
  }
  if (!Array.isArray(interests) || !interests.every((interest) => typeof interest === 'string')) {
    throw new ApiError('The profile API returned invalid interests.');
  }

  return {
    profile,
    preferences,
    host: host as JsonRecord | null,
    interests,
  };
}