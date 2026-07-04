"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { UtensilsCrossed } from "lucide-react";
import type { ChefPerformance } from "../_services/staff.service";

interface PerformanceChartProps {
  data: ChefPerformance[];
}

interface TooltipPayload {
  value: number;
  payload: { items: number; fullName: string };
}

interface TooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}

const BAR_COLORS = ['#f97316', '#fb923c', '#fdba74', '#fed7aa', '#ea580c'];

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const { value, payload: data } = payload[0];
  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-100 px-3.5 py-2.5 min-w-[130px]">
      <p className="text-[12px] font-bold text-slate-800">{data.fullName}</p>
      <p className="text-[13px] font-black text-[#f97316] mt-1">
        {value} <span className="text-[10px] font-semibold text-slate-400">min avg</span>
      </p>
      <p className="text-[10px] text-slate-400 mt-0.5">{data.items} items completed</p>
    </div>
  );
}

export default function PerformanceChart({ data }: PerformanceChartProps) {
  const chartData = data
    .filter(d => d.avgPrepTimeSeconds !== null && d.completedItems > 0)
    .map(d => ({
      name: d.name.split(' ')[0],
      fullName: d.name,
      minutes: Math.round((d.avgPrepTimeSeconds ?? 0) / 60 * 10) / 10,
      items: d.completedItems,
    }));

  if (!chartData.length) {
    return (
      <div className="flex flex-col items-center justify-center h-[200px] text-slate-400 gap-3">
        <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center">
          <UtensilsCrossed className="w-5 h-5 text-slate-300" strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <p className="text-[12px] font-semibold text-slate-500">No performance data yet</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Data appears once chefs complete orders</p>
        </div>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#cbd5e1' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) => `${v}m`}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc', radius: 8 }} />
        <Bar dataKey="minutes" radius={[7, 7, 0, 0]} maxBarSize={52}>
          {chartData.map((_, i) => (
            <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
