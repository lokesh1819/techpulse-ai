/**
 * Private Vercel Schedules handler for automated 24/7 RSS/Atom collection.
 * Invoked every 15 minutes by Vercel's scheduler — not publicly reachable.
 */
import { handleSchedule } from '@vercel/schedules';
import { runFeedCollection } from '../worker/collector';
import { getVercelEnv } from './_lib/envAdapter';

export const POST = handleSchedule(async (metadata) => {
  const env = getVercelEnv();
  const summary = await runFeedCollection(env, {
    trigger: 'cron',
    maxSources: Number.parseInt(env.MAX_SOURCES_PER_RUN || '10', 10) || 10,
  });

  console.log(
    `[TechPulse Schedule] name=${metadata.name} exec=${metadata.executionId} polled=${summary.sourcesPolled} inserted=${summary.insertedTotal} dup=${summary.duplicatesTotal} errors=${summary.errorsTotal} ms=${summary.durationMs}`
  );
});
