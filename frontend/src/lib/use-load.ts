import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './api';

/**
 * Loads data when `key` changes and exposes loading and error state. Answers that
 * arrive after a newer request started are dropped.
 */
export function useLoad<T>(load: () => Promise<T>, key = '') {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({ data: null, error: '', loading: true });
  const latest = useRef(0);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await loader.current();
      if (id === latest.current) setState({ data, error: '', loading: false });
    } catch (e) {
      if (id === latest.current) setState((s) => ({ ...s, error: errorMessage(e), loading: false }));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [key, reload]);

  return { ...state, reload };
}
