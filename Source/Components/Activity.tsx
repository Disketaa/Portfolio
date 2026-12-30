import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import { useRef } from 'react';
import { AnimatedCount } from './AnimatedCount.tsx';
import { useActivityCountUp } from './UseCountUp.ts';
import {
  activity,
  summarizeActivityDays,
  formatActivityNumber,
  formatActivityDate,
} from '../Content/Activity.ts';
import { getIconMaskStyle, getIconUrl } from './IconAssets.ts';
import { ActivityCalendar } from './ActivityCalendar.tsx';
import { ActivityWave } from './ActivityWave.tsx';
import { getTagToneStyle } from './TagTone.ts';
import type { TagTone } from './TagTone.ts';

const activityLabel = 'Активность';
const calendarStats = summarizeActivityDays(activity.days);
const calendarMetrics = [
  {
    label: 'Активных дней',
    value: calendarStats.activeDays,
    note: 'За 12 месяцев.',
    tone: 'green' as const,
  },
  {
    label: 'Рекордная серия',
    value: calendarStats.longestStreak,
    note: 'Дней подряд.',
    tone: 'orange' as const,
  },
];
const profileMetrics = [
  {
    label: 'Контрибуции',
    value: activity.contributions,
    note: 'Календарь GitHub / 12 мес.',
  },
  { label: 'Репозитории', value: activity.publicRepositories, note: 'Собственные публичные.' },
];

function DateValue({ value, short = false }: { value: string | null; short?: boolean }) {
  return value ? <time dateTime={value}>{formatActivityDate(value, short)}</time> : <span>—</span>;
}
function GitHubLink() {
  return (
    <a
      className="activity-profile-link motion-color"
      href={activity.profileUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span>Disketaa / GitHub</span>
      <span
        className="pixel-icon activity-link-icon"
        aria-hidden="true"
        style={getIconMaskStyle('LinkArrow')}
      />
    </a>
  );
}
function CommitCount() {
  const value = activity.commits;
  return (
    <h2
      id="activity-title"
      className="section-title section-title-compact activity-title"
      aria-label={formatActivityNumber(value) + ' публичных коммитов за 12 месяцев'}
    >
      <span className="activity-commit-count" aria-hidden="true">
        <AnimatedCount value={value} />
      </span>
      <br />
      <span>
        <HeadingText>коммитов за год.</HeadingText>
      </span>
    </h2>
  );
}
function Heading() {
  return (
    <>
      <SectionDivider label={activityLabel} />
      <div className="activity-heading section-heading section-heading-row">
        <CommitCount />
        <GitHubLink />
      </div>
    </>
  );
}
function ActivityMetrics({
  metrics,
}: {
  metrics: readonly { label: string; value: number | null; note: string; tone?: TagTone }[];
}) {
  return (
    <dl className="activity-metrics">
      {metrics.map((metric) => (
        <div className="activity-metric" key={metric.label}>
          <dt className="mono">{metric.label}</dt>
          <dd
            className="activity-metric-value"
            data-tone={metric.tone}
            style={getTagToneStyle(metric.tone)}
          >
            <AnimatedCount value={metric.value} />
          </dd>
          <dd className="activity-metric-note">{metric.note}</dd>
        </div>
      ))}
    </dl>
  );
}
function Period() {
  return (
    <span className="mono activity-period">
      {activity.period ? (
        <>
          <DateValue value={activity.period.from} short /> —{' '}
          <DateValue value={activity.period.to} short />
        </>
      ) : (
        '12 месяцев / Данные недоступны'
      )}
    </span>
  );
}
function CalendarPanel() {
  return (
    <div className="activity-calendar-panel">
      <div className="activity-kicker">
        <span className="mono">Календарь контрибуций</span>
        <Period />
      </div>
      <ActivityCalendar days={activity.days} />
    </div>
  );
}
function EditorialStatisticsLayout() {
  return (
    <div className="activity-editorial">
      <div className="activity-editorial-detail">
        <div className="activity-art-slot" aria-hidden="true">
          <ActivityWave />
        </div>
        <ActivityMetrics metrics={calendarMetrics} />
      </div>
      <div className="activity-editorial-detail">
        <CalendarPanel />
        <ActivityMetrics metrics={profileMetrics} />
      </div>
    </div>
  );
}
export function Activity() {
  const sectionRef = useRef<HTMLElement>(null);
  useActivityCountUp(sectionRef);
  return (
    <section
      id="activity"
      ref={sectionRef}
      className="activity-section section-start"
      data-timeline-label={activityLabel}
      data-timeline-icon={getIconUrl('Benchmark')}
      aria-labelledby="activity-title"
    >
      <Heading />
      <div className="activity-layout">
        {activity.unavailableReason && (
          <p className="activity-empty">
            Некоторые данные пока недоступны. Показаны только подтверждённые публичные показатели.
          </p>
        )}
        <EditorialStatisticsLayout />
      </div>
    </section>
  );
}
