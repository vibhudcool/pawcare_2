import { cn } from "@/lib/utils";

/**
 * Tiny dependency-free SVG charts so dashboards stay light and work offline.
 * All of them are server-rendered SVG (no client JavaScript needed).
 */

export function BarChart({
  data,
  formatValue = (value: number) => String(value),
  tone = "bg-burgundy",
  className,
}: {
  data: { label: string; value: number }[];
  formatValue?: (value: number) => string;
  tone?: string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <div className={cn("space-y-3", className)}>
      {data.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">{item.label}</span>
            <span className="font-bold text-burgundy">
              {formatValue(item.value)}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-sm bg-secondary/60">
            <div
              className={cn("h-full rounded-sm transition-all", tone)}
              style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LineChart({
  points,
  className,
  height = 180,
}: {
  points: { label: string; value: number }[];
  className?: string;
  height?: number;
}) {
  const width = 560;
  const padding = 24;
  const max = Math.max(1, ...points.map((point) => point.value));
  const stepX =
    points.length > 1
      ? (width - padding * 2) / (points.length - 1)
      : width - padding * 2;
  const coords = points.map((point, index) => ({
    x: padding + stepX * index,
    y:
      height -
      padding -
      (point.value / max) * (height - padding * 2),
  }));
  const path = coords
    .map((coord, index) => `${index === 0 ? "M" : "L"}${coord.x},${coord.y}`)
    .join(" ");

  return (
    <div className={cn("space-y-2", className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        role="img"
        aria-label="Trend chart"
      >
        <line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="1"
        />
        {coords.map((coord, index) => (
          <circle
            key={index}
            cx={coord.x}
            cy={coord.y}
            r="4"
            className="fill-burgundy"
          />
        ))}
        <path
          d={path}
          fill="none"
          className="stroke-burgundy"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex justify-between text-[11px] font-semibold text-muted-foreground">
        {points.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  className,
}: {
  data: { label: string; value: number; color: string }[];
  className?: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className={cn("flex items-center gap-5", className)}>
      <svg viewBox="0 0 140 140" className="h-32 w-32 -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          className="stroke-secondary"
          strokeWidth="16"
        />
        {total > 0 &&
          data.map((item) => {
            const length = (item.value / total) * circumference;
            const dash = `${length} ${circumference - length}`;
            const node = (
              <circle
                key={item.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="16"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return node;
          })}
      </svg>
      <ul className="space-y-1.5 text-sm">
        {data.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-muted-foreground">{item.label}</span>
            <span className="font-bold text-foreground">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
