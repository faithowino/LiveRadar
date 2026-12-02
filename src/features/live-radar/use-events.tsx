import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import {
  createEvent as createEventRequest,
  fetchCategories,
  fetchEvents,
  recordEventMetric,
  type ApiCategory,
  type CreateEventRequest,
} from '../../lib/api';
import type { Event } from '../../types/event';

type EventsContextValue = {
  events: Event[];
  categories: ApiCategory[];
  isLoading: boolean;
  error: string | null;
  categoriesError: string | null;
  refresh: () => Promise<void>;
  createEvent: (payload: CreateEventRequest) => Promise<Event>;
  recordMetric: (eventId: string, type: 'map_view' | 'directions_click') => Promise<void>;
};

const EventsContext = createContext<EventsContextValue | null>(null);

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'An unexpected API error occurred.';
}

export function EventsProvider({ children }: PropsWithChildren) {
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const categoriesRef = useRef<ApiCategory[]>([]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    let activeCategories = categoriesRef.current;

    try {
      activeCategories = await fetchCategories();
      categoriesRef.current = activeCategories;
      setCategories(activeCategories);
      setCategoriesError(null);
    } catch (requestError) {
      setCategoriesError(getErrorMessage(requestError));
    }

    try {
      setEvents(await fetchEvents(activeCategories));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createEvent = useCallback(
    async (payload: CreateEventRequest) => {
      const event = await createEventRequest(payload, categoriesRef.current);
      setEvents((currentEvents) => [
        event,
        ...currentEvents.filter((currentEvent) => currentEvent.id !== event.id),
      ]);
      await refresh();
      return event;
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      events,
      categories,
      isLoading,
      error,
      categoriesError,
      refresh,
      createEvent,
      recordMetric: recordEventMetric,
    }),
    [categories, categoriesError, createEvent, error, events, isLoading, refresh],
  );

  return <EventsContext.Provider value={value}>{children}</EventsContext.Provider>;
}

export function useEvents() {
  const context = useContext(EventsContext);
  if (!context) throw new Error('useEvents must be used inside EventsProvider');
  return context;
}
