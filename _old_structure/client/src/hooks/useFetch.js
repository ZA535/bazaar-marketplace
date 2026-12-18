import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../api/client';

/** GET a URL and keep { data, loading, error }. Pass null to skip. */
export function useFetch(url) {
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: '' });
  const reqId = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!url) return;
      const id = ++reqId.current;
      if (!silent) setState((s) => ({ ...s, loading: true, error: '' }));
      try {
        const { data } = await api.get(url);
        if (id === reqId.current) setState({ data, loading: false, error: '' });
      } catch (err) {
        if (id === reqId.current) setState((s) => ({ ...s, loading: false, error: errMsg(err) }));
      }
    },
    [url]
  );

  useEffect(() => {
    load();
  }, [load]);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload: load, setData };
}

const cache = new Map();

/** Like useFetch but shares one request/result per URL for the whole session. */
export function useCached(url) {
  const [data, setData] = useState(() => cache.get(url)?.data ?? null);
  useEffect(() => {
    let alive = true;
    let entry = cache.get(url);
    if (!entry) {
      entry = { promise: api.get(url).then((r) => r.data) };
      cache.set(url, entry);
      entry.promise.then((d) => (entry.data = d)).catch(() => cache.delete(url));
    }
    entry.promise.then((d) => alive && setData(d)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [url]);
  return data;
}

export const clearCache = (url) => (url ? cache.delete(url) : cache.clear());
