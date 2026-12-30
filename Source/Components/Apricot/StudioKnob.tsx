// Read-only rendering of Apricot src/shared/ui/StudioKnob.tsx (no Tauri or editing handlers).
const RADIUS = 18;

const pointOnArc = (angle: number) => {
  const radians = (angle * Math.PI) / 180;
  return { x: 24 + RADIUS * Math.cos(radians), y: 24 + RADIUS * Math.sin(radians) };
};

// Starts at the bottom center, sweeps left-up and returns to the bottom.
const arcPath = (progress: number) => {
  if (progress >= 0.999) {
    return `M 24 ${String(24 - RADIUS)} A ${String(RADIUS)} ${String(RADIUS)} 0 1 1 24 ${String(24 + RADIUS)} A ${String(RADIUS)} ${String(RADIUS)} 0 1 1 24 ${String(24 - RADIUS)}`;
  }
  const start = pointOnArc(90);
  const end = pointOnArc(90 + progress * 360);
  return `M ${String(start.x)} ${String(start.y)} A ${String(RADIUS)} ${String(RADIUS)} 0 ${String(progress > 0.5 ? 1 : 0)} 1 ${String(end.x)} ${String(end.y)}`;
};

export function StudioKnob({ seconds }: { seconds: number }) {
  const progress = seconds / 30;
  return (
    <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" className="ap-knob">
      <circle cx="24" cy="24" r="16" fill="color-mix(in srgb, #FB9F3A 18%, #2C2C2E)" />
      {progress > 0 && (
        <path
          d={arcPath(progress)}
          fill="none"
          stroke="#FB9F3A"
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      <text
        x="24"
        y="28"
        textAnchor="middle"
        fill="rgb(255 255 255 / 60%)"
        fontSize="10"
        fontWeight="700"
      >
        {seconds}
      </text>
    </svg>
  );
}
