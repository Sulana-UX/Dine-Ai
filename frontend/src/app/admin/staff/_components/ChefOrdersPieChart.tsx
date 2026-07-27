"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { ChefHat } from "lucide-react";
import type { ChefPerformance } from "../_services/staff.service";

const SLICE_COLORS = [
  "#f97316", "#3b82f6", "#10b981", "#8b5cf6",
  "#ef4444", "#f59e0b", "#06b6d4", "#ec4899",
];

// ── Loading skeleton ──────────────────────────────────────────────────────────

export function PieChartSkeleton() {
  return (
    <div className="animate-pulse flex flex-col items-center gap-5">
      {/* Donut ring */}
      <div className="relative w-[160px] h-[160px] flex-shrink-0">
        <div className="absolute inset-0 rounded-full bg-slate-100" />
        <div className="absolute inset-[28px] rounded-full bg-white" />
        {/* Center label placeholders */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
          <div className="h-6 w-10 rounded-lg bg-slate-200" />
          <div className="h-2 w-16 rounded-full bg-slate-100" />
        </div>
      </div>

      {/* Legend rows */}
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 w-full px-4">
        {[52, 40, 60].map((w, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-slate-200 flex-shrink-0" />
            <div className="h-2 rounded-full bg-slate-100" style={{ width: w }} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Tooltip ───────────────────────────────────────────────────────────────────

interface SliceDatum {
  name:     string;
  fullName: string;
  value:    number;
  color:    string;
}

interface TooltipPayload {
  payload: SliceDatum;
}

function CustomTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  total: number;
}) {
  if (!active || !payload?.length) return null;
  const { fullName, value } = payload[0].payload;
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-100 px-3.5 py-2.5 min-w-[138px]">
      <p className="text-[12px] font-bold text-slate-800 leading-snug">{fullName}</p>
      <p className="text-[14px] font-black text-[#f97316] mt-1 leading-none">
        {value}
        <span className="text-[10px] font-semibold text-slate-400 ml-1">orders</span>
      </p>
      <p className="text-[10px] text-slate-400 mt-0.5">{pct}% of today's total</p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface ChefOrdersPieChartProps {
  data:       ChefPerformance[];
  isLoading?: boolean;
}

export default function ChefOrdersPieChart({ data, isLoading }: ChefOrdersPieChartProps) {
  if (isLoading) return <PieChartSkeleton />;

  const slices: SliceDatum[] = data
    .filter((d) => d.completedItems > 0)
    .map((d, i) => ({
      name:     d.name.split(" ")[0],
      fullName: d.name,
      value:    d.completedItems,
      color:    SLICE_COLORS[i % SLICE_COLORS.length],
    }));

  const total = slices.reduce((s, d) => s + d.value, 0);

  if (!slices.length) {
    return (
      <div className="flex flex-col items-center justify-center h-[220px] gap-3 text-slate-400">
        <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center">
          <ChefHat className="w-5 h-5 text-slate-300" strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <p className="text-[12px] font-semibold text-slate-500">No orders completed yet</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Updates as chefs complete orders today
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Donut chart */}
      <div className="relative w-full" style={{ height: 200 }}>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={slices}
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={90}
              paddingAngle={2}
              dataKey="value"
              isAnimationActive
              animationBegin={80}
              animationDuration={900}
              animationEasing="ease-out"
            >
              {slices.map((slice, i) => (
                <Cell
                  key={i}
                  fill={slice.color}
                  stroke="white"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              content={(props) => (
                <CustomTooltip
                  active={props.active}
                  payload={props.payload as unknown as TooltipPayload[] | undefined}
                  total={total}
                />
              )}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center label — absolutely centered over the donut hole */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[26px] font-black text-slate-800 leading-none">
            {total}
          </span>
          <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.18em] mt-1">
            orders today
          </span>
        </div>
      </div>

      {/* Custom HTML legend */}
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 w-full px-2">
        {slices.map((s, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: s.color }}
            />
            <span className="text-[11px] font-semibold text-slate-500">{s.name}</span>
            <span className="text-[11px] font-black text-slate-700">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
