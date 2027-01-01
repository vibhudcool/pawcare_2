"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const axisProps = {
  stroke: "var(--muted)",
  fontSize: 10,
  tickLine: false,
  axisLine: false,
} as const;

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--line)",
  background: "var(--surface)",
  color: "var(--ink)",
  fontSize: 12,
  padding: "6px 10px",
} as const;

export function ActivityAreaChart({ data }: { data: Array<{ label: string; value: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8A0BF" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#E8A0BF" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
        <YAxis {...axisProps} width={28} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="value" stroke="#A64D79" strokeWidth={2} fill="url(#activityFill)" name="Writers" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MoodLineChart({ data }: { data: Array<{ label: string; value: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={190}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis dataKey="label" {...axisProps} interval={4} />
        <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} {...axisProps} width={24} />
        <Tooltip contentStyle={tooltipStyle} />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#B8A4E3"
          strokeWidth={2.5}
          dot={{ r: 2.5, fill: "#B8A4E3" }}
          connectNulls
          name="Mood"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

const MOOD_COLORS: Record<string, string> = {
  happy: "#F7C948",
  excited: "#F58A3C",
  loved: "#E8A0BF",
  calm: "#8FD9C2",
  sad: "#8FB8E0",
  stressed: "#B8A4E3",
  angry: "#E07A7A",
  tired: "#A7ADB8",
  "missing-you": "#D48FD9",
};

export function MoodBarChart({ data }: { data: Array<{ mood: string; count: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis dataKey="mood" {...axisProps} interval={0} angle={-18} textAnchor="end" height={44} />
        <YAxis {...axisProps} width={24} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Days">
          {data.map((entry) => (
            <Cell key={entry.mood} fill={MOOD_COLORS[entry.mood] ?? "#E8A0BF"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GrowthBarChart({
  data,
}: {
  data: Array<{ label: string; users: number; couples: number; diaries: number }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis {...axisProps} width={26} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="users" fill="#E8A0BF" radius={[4, 4, 0, 0]} name="New members" />
        <Bar dataKey="couples" fill="#B8A4E3" radius={[4, 4, 0, 0]} name="New couples" />
        <Bar dataKey="diaries" fill="#A64D79" radius={[4, 4, 0, 0]} name="Diaries" />
      </BarChart>
    </ResponsiveContainer>
  );
}
