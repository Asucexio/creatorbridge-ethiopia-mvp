"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatETB } from "@/lib/money";

const axisStyle = { fontSize: 11, fill: "#7A756B" };

export function RevenueTrendChart({
  data,
}: {
  data: Array<{ label: string; revenue: number; orders: number }>;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 6, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2F6B54" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#2F6B54" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="#E7E1D5" vertical={false} />
          <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis
            tick={axisStyle}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => (value >= 1000 ? `${Math.round(value / 1000)}k` : String(value))}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E7E1D5",
              fontSize: 12,
              boxShadow: "0 12px 32px -20px rgba(22,38,30,.4)",
            }}
            formatter={(value: number, name: string) =>
              name === "revenue" ? [formatETB(value * 100), "Attributed revenue"] : [value, "Orders"]
            }
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#205541"
            strokeWidth={2.2}
            fill="url(#revenueFill)"
            dot={{ r: 3, fill: "#D99A35", stroke: "#fff", strokeWidth: 1.5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RoasBarChart({
  data,
}: {
  data: Array<{ name: string; roas: number | null }>;
}) {
  const chartData = data.map((d) => ({
    name: d.name.length > 18 ? `${d.name.slice(0, 17)}…` : d.name,
    roas: d.roas === null ? 0 : Number(d.roas.toFixed(2)),
  }));
  const colors = ["#205541", "#2F6B54", "#D99A35", "#B85C3A", "#7BA592", "#E9B45B"];
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 6, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" stroke="#E7E1D5" vertical={false} />
          <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} interval={0} />
          <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: "1px solid #E7E1D5", fontSize: 12 }}
            formatter={(value: number) => [`${value.toFixed(2)}×`, "ROAS"]}
          />
          <Bar dataKey="roas" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {chartData.map((entry, index) => (
              <Cell key={entry.name} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
