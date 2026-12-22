import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient, type QueryFilters } from '@tanstack/react-query';

// Only opt existing read queries into the page refresh. Mutations never enter this path.
export const sharePointRead = {
  meta: { plannerListRead: true },
  refetchOnMount: 'always',
  refetchOnWindowFocus: false,
  refetchInterval: false,
} as const;
const TEN_MINUTES = 10 * 60 * 1000;
const activeReads: QueryFilters = { type: 'active', predicate: q => q.meta?.plannerListRead === true };
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const refreshTime = (ms: number) => clock.format(ms);

function validPage(data: unknown) {
  if (!data || typeof data !== 'object') return data !== undefined;
  if ('invalid' in data && data.invalid === true) return false;
  const next = 'continuation' in data ? data.continuation : null;
  return !(next && typeof next === 'object' && 'kind' in next && next.kind === 'invalid');
}

export function useSharePointRefresh() {
  const client = useQueryClient();
  const [openedAt] = useState(Date.now);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [incomplete, setIncomplete] = useState(false);
  const invoke = useRef<() => void>(() => {});
  const refresh = useCallback(() => invoke.current(), []);

  useEffect(() => {
    let mounted = true, busy = false, away = document.visibilityState === 'hidden';
    const cache = client.getQueryCache();
    const run = async (opening = false) => {
      if (!mounted || busy) return;
      const targets = new Set(cache.findAll(activeReads));
      if (!targets.size) return;
      busy = true;
      try {
        // On open, useQuery has already started the mounted readers. Join them;
        // do not issue a second request for a reader that just completed.
        await client.refetchQueries({ type: 'active', predicate: q => targets.has(q) &&
          (!opening || q.state.fetchStatus !== 'idle' || Math.max(q.state.dataUpdatedAt, q.state.errorUpdatedAt) < openedAt) },
          { cancelRefetch: false });
        if (!mounted) return;
        const visible = cache.findAll(activeReads);
        if (visible.some(q => !targets.has(q))) {
          // Filters, search or paging changed during the read; join the new view before stamping it.
          queueMicrotask(() => { void run(true); });
          return;
        }
        const ok = visible.length > 0 && visible.every(({ state }) => state.status === 'success' &&
          state.fetchStatus === 'idle' && state.dataUpdatedAt > 0 && validPage(state.data));
        setIncomplete(!ok);
        if (ok) setLastUpdated(Math.max(...visible.map(q => q.state.dataUpdatedAt)));
      } catch {
        if (mounted) setIncomplete(true); // Keep the previous good time; readers show their own errors.
      } finally { busy = false; }
    };
    const reread = () => { void run(); };
    const leave = () => { away = true; };
    const enter = () => {
      if (!away || document.visibilityState === 'hidden') return;
      away = false;
      reread();
    };
    const visibility = () => { if (document.visibilityState === 'hidden') leave(); else enter(); };
    invoke.current = reread;
    queueMicrotask(() => { void run(true); });
    const timer = window.setInterval(reread, TEN_MINUTES);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('blur', leave);
    window.addEventListener('focus', enter);
    return () => {
      mounted = false;
      invoke.current = () => {};
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('blur', leave);
      window.removeEventListener('focus', enter);
    };
  }, [client, openedAt]);
  return { refresh, lastUpdated, incomplete };
}
