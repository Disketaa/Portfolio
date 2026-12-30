import { formatCount } from './CountFormat.ts';
import type { CountPresentation } from './CountFormat.ts';

export function AnimatedCount({
  value,
  format,
  prefix,
  suffix,
}: { value: number | null } & CountPresentation) {
  const display = formatCount(value, format, prefix, suffix);
  return (
    <span className="activity-animated-count" aria-label={display}>
      <span className="activity-counter-reserve" aria-hidden="true">
        {display}
      </span>
      <span
        data-activity-count={value ?? undefined}
        data-count-format={format}
        data-count-prefix={prefix}
        data-count-suffix={suffix}
        aria-hidden="true"
      >
        {display}
      </span>
    </span>
  );
}
