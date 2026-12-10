import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getPerson } from '../storage/store';
import { SavedPerson } from '../storage/types';

type PersonRoute = {
  person: SavedPerson | null;
  /** Storage lookup finished (or no id was requested). */
  ready: boolean;
  /** Id was in the URL, but no matching partner exists for this user. */
  missing: boolean;
};

/**
 * Resolves a partner from a deep-linkable `personId`.
 * Screens pass only the id in the URL; the full card is loaded here.
 */
export function usePersonRoute(personId?: string): PersonRoute {
  const { user } = useAuth();
  const [person, setPerson] = useState<SavedPerson | null>(null);
  const [ready, setReady] = useState(!personId);

  useEffect(() => {
    if (!personId) {
      setPerson(null);
      setReady(true);
      return;
    }
    if (!user) {
      return;
    }

    let cancelled = false;
    setReady(false);

    getPerson(user.id, personId)
      .then((found) => {
        if (!cancelled) {
          setPerson(found);
          setReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPerson(null);
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [personId, user]);

  return {
    person: personId ? person : null,
    ready,
    missing: Boolean(ready && personId && !person),
  };
}
