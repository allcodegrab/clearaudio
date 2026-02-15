/**
 * ShudhVaani - Stats Section Component
 * Accessible statistics display
 */

import type { FilterStatistics } from '@/shared/types';

interface StatsSectionProps {
  statistics: FilterStatistics;
}

/**
 * Format duration in human readable format
 */
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return `${seconds}s`;
}

/**
 * Format duration for screen readers
 */
function formatDurationAccessible(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ${remainingMinutes} ${remainingMinutes === 1 ? 'minute' : 'minutes'}`;
  }
  if (minutes > 0) {
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  }
  return `${seconds} ${seconds === 1 ? 'second' : 'seconds'}`;
}

/**
 * Stats Section Component with accessibility support
 */
export function StatsSection({ statistics }: StatsSectionProps): JSX.Element {
  return (
    <section class="stats-section" aria-labelledby="stats-heading">
      <h2 id="stats-heading" class="quick-settings__title">
        Session Statistics
      </h2>

      <div class="stats-grid" role="list">
        <div class="stat-item" role="listitem">
          <div
            class="stat-item__value"
            aria-describedby="detected-label"
          >
            {statistics.totalDetections}
          </div>
          <div id="detected-label" class="stat-item__label">
            Detected
          </div>
          <span class="sr-only">
            {statistics.totalDetections} instances detected
          </span>
        </div>

        <div class="stat-item" role="listitem">
          <div
            class="stat-item__value"
            aria-describedby="filtered-label"
          >
            {statistics.totalFiltered}
          </div>
          <div id="filtered-label" class="stat-item__label">
            Filtered
          </div>
          <span class="sr-only">
            {statistics.totalFiltered} instances filtered
          </span>
        </div>

        <div class="stat-item" role="listitem">
          <div
            class="stat-item__value"
            aria-describedby="processed-label"
          >
            {formatDuration(statistics.audioProcessedMs)}
          </div>
          <div id="processed-label" class="stat-item__label">
            Processed
          </div>
          <span class="sr-only">
            {formatDurationAccessible(statistics.audioProcessedMs)} of audio processed
          </span>
        </div>
      </div>
    </section>
  );
}
