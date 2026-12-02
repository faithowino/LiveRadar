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
  fetchSavedEvents,
  saveEvent,
  unsaveEvent,
} from '../../lib/api';
import type { Event } from '../../types/event';
import { useEvents } from './use-events';
import { useProfile } from './use-profile';

type SavedEventsContextValue = {
  savedEventIds: string[];
  savedEvents: Event[];
  canSave: boolean;
  isLoading: boolean;
  error: string | null;
  pendingEventIds: string[];
  refresh: () => Promise<void>;
  toggleSaved: (eventId: string) => Promise<void>;
};

const SavedEventsContext = createContext<SavedEventsContextValue | null>(null);

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Could not sync saved events.';
}

export function SavedEventsProvider({ children }: PropsWithChildren) {
  const { userId } = useProfile();
  const { events } = useEvents();
  const [savedEventIds, setSavedEventIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingEventIds, setPendingEventIds] = useState<string[]>([]);
  const pending = useRef(new Set<string>());
  const requestSequence = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestSequence.current;
    if (!userId) {
      setSavedEventIds([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const savedRecords = await fetchSavedEvents(userId);
      if (requestId === requestSequence.current) {
        setSavedEventIds(savedRecords.map((record) => record.event_id));
      }
    } catch (requestError) {
      if (requestId === requestSequence.current) setError(getErrorMessage(requestError));
    } finally {
      if (requestId === requestSequence.current) setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
    return () => {
      requestSequence.current += 1;
    };
  }, [refresh]);

  const toggleSaved = useCallback(
    async (eventId: string) => {
      if (!userId) throw new Error('Sign in before saving events.');
      if (pending.current.has(eventId)) return;

      pending.current.add(eventId);
      setPendingEventIds([...pending.current]);
      setError(null);
      const isSaved = savedEventIds.includes(eventId);

      try {
        if (isSaved) {
          await unsaveEvent(userId, eventId);
          setSavedEventIds((currentIds) => currentIds.filter((id) => id !== eventId));
        } else {
          await saveEvent(userId, eventId);
          setSavedEventIds((currentIds) =>
            currentIds.includes(eventId) ? currentIds : [...currentIds, eventId],
          );
        }
      } catch (requestError) {
        setError(getErrorMessage(requestError));
        throw requestError;
      } finally {
        pending.current.delete(eventId);
        setPendingEventIds([...pending.current]);
      }
    },
    [savedEventIds, userId],
  );

  const value = useMemo(
    () => ({
      savedEventIds,
      savedEvents: events.filter((event) => savedEventIds.includes(event.id)),
      canSave: Boolean(userId),
      isLoading,
      error,
      pendingEventIds,
      refresh,
      toggleSaved,
    }),
    [
      error,
      events,
      isLoading,
      pendingEventIds,
      refresh,
      savedEventIds,
      toggleSaved,
      userId,
    ],
  );

  return <SavedEventsContext.Provider value={value}>{children}</SavedEventsContext.Provider>;
}

export function useSavedEvents() {
  const context = useContext(SavedEventsContext);
  if (!context) throw new Error('useSavedEvents must be used inside SavedEventsProvider');
  return context;
}
