/**
 * ShudhVaani - Statistics Dashboard Page
 *
 * Displays comprehensive filtering statistics:
 * - Total detections and filters
 * - Breakdown by category
 * - Breakdown by language
 * - Session statistics
 * - Time-based analytics
 */

import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import type { FilterCategory, FilterStatistics, LanguageCode } from '@/shared/types';
import { MessageType } from '@/shared/types';
import { ALL_CATEGORIES, SUPPORTED_LANGUAGES } from '@/shared/constants';

/**
 * Send message to background script
 */
async function sendMessage<T, R>(type: MessageType, payload?: T): Promise<R | null> {
  try {
    const response = await chrome.runtime.sendMessage({
      type,
      payload: payload ?? null,
      timestamp: Date.now(),
    });
    return response.success ? response.data : null;
  } catch (error) {
    console.error('Failed to send message:', error);
    return null;
  }
}

/**
 * Default statistics
 */
const DEFAULT_STATS: FilterStatistics = {
  totalDetections: 0,
  totalFiltered: 0,
  byCategory: {
    profanity: 0,
    casteism: 0,
    sexism: 0,
    communalism: 0,
    aggression: 0,
  },
  byLanguage: {
    en: 0,
    hi: 0,
    ta: 0,
    te: 0,
    bn: 0,
    mr: 0,
    gu: 0,
    kn: 0,
    ml: 0,
    pa: 0,
  },
  audioProcessedMs: 0,
  sessionStart: Date.now(),
  lastUpdated: Date.now(),
};

/**
 * Category display names
 */
const CATEGORY_NAMES: Record<FilterCategory, string> = {
  profanity: 'Profanity',
  casteism: 'Casteism',
  sexism: 'Sexism',
  communalism: 'Communalism',
  aggression: 'Aggression',
};

/**
 * Category colors for visual distinction
 */
const CATEGORY_COLORS: Record<FilterCategory, string> = {
  profanity: '#1a1a1a',
  casteism: '#3d3a34',
  sexism: '#5c5850',
  communalism: '#78746c',
  aggression: '#a8a49c',
};

/**
 * Format duration in human readable form
 */
function formatDuration(ms: number): string {
  if (ms < 1000) {return `${ms}ms`;}
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) {return `${seconds}s`;}
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {return `${minutes}m ${seconds % 60}s`;}
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

/**
 * Format large numbers
 */
function formatNumber(num: number): string {
  if (num >= 1000000) {return `${(num / 1000000).toFixed(1)}M`;}
  if (num >= 1000) {return `${(num / 1000).toFixed(1)}K`;}
  return num.toString();
}

/**
 * Stat card component
 */
function StatCard({
  title,
  value,
  subtitle,
  icon,
  color = 'var(--color-primary)',
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: JSX.Element;
  color?: string;
}): JSX.Element {
  return (
    <div class="stat-card">
      <div class="stat-card__icon" style={{ backgroundColor: `${color}15`, color }}>
        {icon}
      </div>
      <div class="stat-card__content">
        <div class="stat-card__value">{value}</div>
        <div class="stat-card__title">{title}</div>
        {subtitle && <div class="stat-card__subtitle">{subtitle}</div>}
      </div>
    </div>
  );
}

/**
 * Progress bar component
 */
function ProgressBar({
  label,
  value,
  total,
  color,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
}): JSX.Element {
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <div class="progress-row">
      <div class="progress-row__header">
        <span class="progress-row__label">{label}</span>
        <span class="progress-row__value">{formatNumber(value)}</span>
      </div>
      <div class="progress-bar">
        <div
          class="progress-bar__fill"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

/**
 * Statistics Page Component
 */
export function StatisticsPage(): JSX.Element {
  const [stats, setStats] = useState<FilterStatistics>(DEFAULT_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  // Load statistics
  useEffect(() => {
    async function loadStats(): Promise<void> {
      const loadedStats = await sendMessage<null, FilterStatistics>(MessageType.GET_STATISTICS);
      if (loadedStats) {
        setStats(loadedStats);
      }
      setIsLoading(false);
    }

    void loadStats();

    // Refresh stats every 5 seconds
    const interval = setInterval(() => {
      void loadStats();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleReset = async (): Promise<void> => {
    if (!confirm('Are you sure you want to reset all statistics? This cannot be undone.')) {
      return;
    }

    setIsResetting(true);
    await sendMessage(MessageType.RESET_STATISTICS);
    setStats(DEFAULT_STATS);
    setIsResetting(false);
  };

  const sessionDuration = Date.now() - stats.sessionStart;
  const totalCategoryFilters = Object.values(stats.byCategory).reduce((a, b) => a + b, 0);
  const totalLanguageFilters = Object.values(stats.byLanguage).reduce((a, b) => a + b, 0);

  // Get top categories
  const sortedCategories = ALL_CATEGORIES
    .filter((cat) => stats.byCategory[cat] > 0)
    .sort((a, b) => stats.byCategory[b] - stats.byCategory[a]);

  // Get active languages
  const activeLanguages = (Object.keys(SUPPORTED_LANGUAGES) as LanguageCode[])
    .filter((lang) => stats.byLanguage[lang] > 0)
    .sort((a, b) => stats.byLanguage[b] - stats.byLanguage[a]);

  if (isLoading) {
    return (
      <div class="loading">
        <div class="loading__spinner" />
      </div>
    );
  }

  return (
    <div>
      <header class="page-header">
        <div class="page-header__row">
          <div>
            <h1 class="page-header__title">Statistics</h1>
            <p class="page-header__description">
              View your content filtering statistics and insights
            </p>
          </div>
          <button
            type="button"
            class="button button--danger button--sm"
            onClick={handleReset}
            disabled={isResetting}
          >
            {isResetting ? 'Resetting...' : 'Reset Statistics'}
          </button>
        </div>
      </header>

      <div class="stats-grid">
        <StatCard
          title="Total Detections"
          value={formatNumber(stats.totalDetections)}
          subtitle="Content flagged by detection"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
          }
          color="#5c5850"
        />
        <StatCard
          title="Total Filtered"
          value={formatNumber(stats.totalFiltered)}
          subtitle="Actions taken"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" />
            </svg>
          }
          color="#1a1a1a"
        />
        <StatCard
          title="Audio Processed"
          value={formatDuration(stats.audioProcessedMs)}
          subtitle="Total audio analyzed"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
            </svg>
          }
          color="#3d3a34"
        />
        <StatCard
          title="Session Duration"
          value={formatDuration(sessionDuration)}
          subtitle="Since last restart"
          icon={
            <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
              <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
            </svg>
          }
          color="#78746c"
        />
      </div>

      <div class="stats-row">
        <div class="settings-card">
          <h2 class="settings-card__title">By Category</h2>
          {sortedCategories.length === 0 ? (
            <div class="empty-list">No detections yet</div>
          ) : (
            <div class="progress-list">
              {sortedCategories.map((category) => (
                <ProgressBar
                  key={category}
                  label={CATEGORY_NAMES[category]}
                  value={stats.byCategory[category]}
                  total={totalCategoryFilters}
                  color={CATEGORY_COLORS[category]}
                />
              ))}
            </div>
          )}
        </div>

        <div class="settings-card">
          <h2 class="settings-card__title">By Language</h2>
          {activeLanguages.length === 0 ? (
            <div class="empty-list">No detections yet</div>
          ) : (
            <div class="progress-list">
              {activeLanguages.map((lang) => (
                <ProgressBar
                  key={lang}
                  label={SUPPORTED_LANGUAGES[lang].nativeName}
                  value={stats.byLanguage[lang]}
                  total={totalLanguageFilters}
                  color="#5c5850"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div class="settings-card">
        <h2 class="settings-card__title">Filter Effectiveness</h2>
        <div class="effectiveness-grid">
          <div class="effectiveness-item">
            <div class="effectiveness-item__label">Detection Rate</div>
            <div class="effectiveness-item__value">
              {stats.totalDetections > 0
                ? `${((stats.totalFiltered / stats.totalDetections) * 100).toFixed(1)}%`
                : '0%'}
            </div>
            <div class="effectiveness-item__description">
              Percentage of detected content that was filtered
            </div>
          </div>
          <div class="effectiveness-item">
            <div class="effectiveness-item__label">Most Common Category</div>
            <div class="effectiveness-item__value">
              {sortedCategories[0] !== undefined ? CATEGORY_NAMES[sortedCategories[0]] : 'N/A'}
            </div>
            <div class="effectiveness-item__description">
              Category with the most detections
            </div>
          </div>
          <div class="effectiveness-item">
            <div class="effectiveness-item__label">Primary Language</div>
            <div class="effectiveness-item__value">
              {activeLanguages[0] !== undefined
                ? SUPPORTED_LANGUAGES[activeLanguages[0]].name
                : 'N/A'}
            </div>
            <div class="effectiveness-item__description">
              Language with the most detections
            </div>
          </div>
        </div>
      </div>

      <div class="settings-card settings-card--info">
        <h3 class="settings-card__subtitle">About Statistics</h3>
        <ul class="info-list">
          <li>Statistics are stored locally and never leave your device</li>
          <li>Session statistics reset when you restart the browser</li>
          <li>Resetting statistics will clear all historical data</li>
          <li>Statistics update in real-time as content is filtered</li>
        </ul>
      </div>
    </div>
  );
}
