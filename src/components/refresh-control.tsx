import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { refreshTime, type useSharePointRefresh } from '@/hooks/use-sharepoint-refresh';

export function RefreshControl({ refresh, lastUpdated, incomplete }: ReturnType<typeof useSharePointRefresh>) {
  return <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <Button type="button" variant="outline" className="h-auto whitespace-normal" onClick={refresh}>
      <RefreshCw aria-hidden="true" />Refresh
    </Button>
    <span role="status" aria-atomic="true" className="text-xs tabular-nums text-foreground" title="Last successful SharePoint reload for this view, in your local time">
      Last updated {lastUpdated === null ? '—' : <time dateTime={new Date(lastUpdated).toISOString()}>{refreshTime(lastUpdated)}</time>}
      {incomplete && ' · Refresh incomplete'}
    </span>
  </div>;
}
