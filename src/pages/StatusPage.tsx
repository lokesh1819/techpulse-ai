import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { SystemStatus } from '@shared/types';
import { api } from '@/lib/api';
import { formatExactTime, formatRelativeTime } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

export function StatusPage({ timezone }: { timezone: string }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getStatus()
      .then((res) => setStatus(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to reach status API'));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--fg)]">
          <Activity className="h-5 w-5 text-[var(--accent)]" />
          System &amp; Ingestion Status
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Live operational transparency for our automated news collection engine.
        </p>
      </div>

      {error ? (
        <Card className="p-6 text-sm text-[var(--danger)]">{error}</Card>
      ) : !status ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              {status.status === 'healthy' && <CheckCircle2 className="h-7 w-7 text-[var(--success)]" />}
              {status.status === 'degraded' && <AlertTriangle className="h-7 w-7 text-[var(--warning)]" />}
              {status.status === 'offline' && <XCircle className="h-7 w-7 text-[var(--danger)]" />}
              <div>
                <h2 className="text-lg font-bold capitalize text-[var(--fg)]">
                  Pipeline {status.status}
                </h2>
                <p className="text-xs text-[var(--fg-subtle)]">Schedule: {status.cronSchedule}</p>
              </div>
            </div>
            <Badge variant={status.status === 'healthy' ? 'success' : status.status === 'degraded' ? 'warning' : 'danger'}>
              {status.environment}
            </Badge>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Total Articles" value={status.totalArticles.toLocaleString()} />
            <MetricCard label="Collected Today" value={status.articlesToday.toLocaleString()} />
            <MetricCard label="Active Sources" value={`${status.healthySources}/${status.activeSources} healthy`} />
            <MetricCard label="Duplicates Filtered" value={status.duplicateCount.toLocaleString()} />
          </div>

          <Card className="p-5 space-y-2.5 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Last collection run</span>
              <span className="font-medium text-[var(--fg)]">
                {status.lastCollectionAt
                  ? `${formatRelativeTime(status.lastCollectionAt)} (${formatExactTime(status.lastCollectionAt, timezone)})`
                  : 'Waiting for first cron execution'}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Next scheduled run</span>
              <span className="font-medium text-[var(--fg)]">
                {formatExactTime(status.nextScheduledCollectionAt, timezone)}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Story clusters</span>
              <span className="font-medium text-[var(--fg)]">{status.clusterCount}</span>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[var(--fg-muted)]">Degraded / failed sources</span>
              <span className="font-medium text-[var(--fg)]">
                {status.degradedSources} degraded · {status.failedSources} failing
              </span>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-[var(--fg-subtle)]">{label}</p>
      <p className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--fg)]">{value}</p>
    </Card>
  );
}
