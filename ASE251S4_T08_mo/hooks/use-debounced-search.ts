import { useEffect, useRef, useState } from 'react';

export interface DebouncedSearchResult<T> {
  search: string;
  setSearch: (value: string) => void;
  filteredItems: T[];
}

/**
 * Hook genérico de búsqueda con debounce.
 * Filtra `items` tras `delayMs` ms sin cambios en la búsqueda.
 */
export function useDebouncedSearch<T>(
  items: T[],
  predicate: (item: T, query: string) => boolean,
  delayMs = 500,
): DebouncedSearchResult<T> {
  const [search, setSearch] = useState('');
  const [filteredItems, setFilteredItems] = useState<T[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      const query = search.trim().toLowerCase();
      if (!query) {
        setFilteredItems([]);
        return;
      }
      setFilteredItems(items.filter((item) => predicate(item, query)));
    }, delayMs);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [search, items, predicate, delayMs]);

  return { search, setSearch, filteredItems };
}

export default useDebouncedSearch;
