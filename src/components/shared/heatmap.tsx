import { cn } from "@/lib/utils";

export type HeatmapWeek = Array<{ key: string; active: boolean; future: boolean }>;

export function StreakHeatmap({ weeks, today }: { weeks: HeatmapWeek[]; today: string }) {
  const monthLabels: Array<{ index: number; label: string }> = [];
  weeks.forEach((week, index) => {
    const first = week[0];
    if (!first) return;
    const month = new Date(`${first.key}T00:00:00Z`).toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
    if (!monthLabels.some((label) => label.label === month) && index < weeks.length - 2) {
      monthLabels.push({ index, label: month });
    }
  });

  return (
    <div className="overflow-x-auto scrollbar-none">
      <div className="inline-flex min-w-full flex-col gap-1.5">
        <div className="flex gap-[3px] pl-7 text-[9.5px] uppercase tracking-wide text-muted">
          {weeks.map((week, index) => {
            const label = monthLabels.find((item) => item.index === index);
            return (
              <span key={week[0]?.key ?? index} className="w-[13px] shrink-0">
                {label ? label.label.slice(0, 3) : ""}
              </span>
            );
          })}
        </div>
        <div className="flex gap-[3px]">
          <div className="mr-1 flex w-6 flex-col justify-between py-[1px] text-[9px] text-muted">
            <span>M</span>
            <span>W</span>
            <span>F</span>
          </div>
          {weeks.map((week, weekIndex) => (
            <div key={week[0]?.key ?? weekIndex} className="flex flex-col gap-[3px]">
              {week.map((day) => (
                <div
                  key={day.key}
                  title={`${day.key}${day.active ? " — wrote a page" : ""}`}
                  className={cn(
                    "size-[13px] rounded-[3px] transition-colors",
                    day.future
                      ? "bg-transparent"
                      : day.active
                        ? "bg-rose-400 hover:bg-rose-500 dark:bg-rose-300 dark:hover:bg-rose-200"
                        : "bg-[var(--line)]/70 hover:bg-rose-200/60",
                    day.key === today && "ring-1 ring-deeprose dark:ring-rose-200",
                  )}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-1.5 pl-7 text-[9.5px] text-muted">
          <span>Less</span>
          <span className="size-[11px] rounded-[3px] bg-[var(--line)]/70" />
          <span className="size-[11px] rounded-[3px] bg-rose-200" />
          <span className="size-[11px] rounded-[3px] bg-rose-400" />
          <span className="size-[11px] rounded-[3px] bg-rose-600" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
