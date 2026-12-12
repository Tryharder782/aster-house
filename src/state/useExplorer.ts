import { useCallback, useEffect, useState } from 'react';
import {
  defaultFilters,
  favoriteKey,
  matches,
  parseUrl,
  readFavorites,
  serializeUrl,
  type Filters,
  type View,
} from '../domain/navigation';
import { unitById } from '../data/catalog';
export function useExplorer() {
  const [initial] = useState(() => parseUrl(window.location.search));
  const [view, setView] = useState(initial.view),
    [notice, setNotice] = useState(initial.notice);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return readFavorites(localStorage.getItem(favoriteKey));
    } catch {
      return [];
    }
  });
  useEffect(() => {
    history.replaceState(null, '', location.pathname + serializeUrl(initial.view));
    const pop = () => {
      const next = parseUrl(location.search);
      setView(next.view);
      setNotice(next.notice);
      history.replaceState(null, '', location.pathname + serializeUrl(next.view));
    };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, [initial]);
  const commit = useCallback((next: View) => {
    const url = location.pathname + serializeUrl(next);
    if (url !== location.pathname + location.search) history.pushState(null, '', url);
    setView(next);
  }, []);
  const selectFloor = (floorId: string | null) => {
    setNotice('');
    commit({ ...view, floorId, unitId: null, interior: undefined });
  };
  const selectUnit = (id: string, inside = false) => {
    const u = unitById[id];
    if (u && matches(u, view.filters)) {
      setNotice('');
      commit({
        ...view,
        floorId: u.floorId,
        unitId: u.id,
        interior: inside && u.typeId === 'one' ? true : undefined,
      });
    }
  };
  const updateFilters = (filters: Filters) => {
    const excluded = view.unitId && !matches(unitById[view.unitId], filters);
    setNotice(
      excluded
        ? 'Your selected apartment is outside these filters. Choose another or reset filters.'
        : '',
    );
    commit({
      ...view,
      unitId: excluded ? null : view.unitId,
      interior: excluded ? undefined : view.interior,
      filters,
    });
  };
  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem(favoriteKey, JSON.stringify({ version: 1, ids: next }));
    } catch {
      setNotice('Favorites are saved for this visit. Browser storage is unavailable.');
    }
  };
  return {
    view,
    notice,
    setNotice,
    favorites,
    selectFloor,
    selectUnit,
    updateFilters,
    resetFilters: () => updateFilters({ ...defaultFilters }),
    backToFloor: () => commit({ ...view, unitId: null, interior: undefined }),
    toggleFavorite,
  };
}
