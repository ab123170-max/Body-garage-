import React from 'react';

export const ProgressRing: React.FC<{
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  label?: string;
  sublabel?: string;
}> = ({
  value,
  max,
  size = 84,
  strokeWidth = 7,
  colorClass = 'text-emerald-600 dark:text-emerald-400',
  label,
  sublabel,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circumference * (1 - ratio);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-300`}
        />
      </svg>
      {(label || sublabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
          {label && <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">{label}</span>}
          {sublabel && <span className="text-[10px] text-slate-500 dark:text-slate-400">{sublabel}</span>}
        </div>
      )}
    </div>
  );
};

export const WeightLineChart: React.FC<{
  data: { label: string; weightKg: number }[];
  targetKg: number;
  unit: 'metric' | 'imperial';
}> = ({ data, targetKg, unit }) => {
  if (data.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-slate-500">
        Log your first weigh-in to plot your weight progression.
      </div>
    );
  }

  const convert = (kg: number) => (unit === 'imperial' ? +(kg * 2.20462).toFixed(1) : +kg.toFixed(1));
  const points = data.map((d) => ({ label: d.label, val: convert(d.weightKg) }));
  const targetVal = convert(targetKg);

  const allVals = [...points.map((p) => p.val), targetVal];
  const minVal = Math.floor(Math.min(...allVals) - 1.5);
  const maxVal = Math.ceil(Math.max(...allVals) + 1.5);
  const range = Math.max(1, maxVal - minVal);

  const width = 460;
  const height = 170;
  const padX = 28;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getX = (idx: number) =>
    points.length === 1 ? padX + plotW / 2 : padX + (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => padY + plotH - ((val - minVal) / range) * plotH;

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.val).toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${getX(points.length - 1).toFixed(1)} ${padY + plotH} L ${getX(0).toFixed(1)} ${padY + plotH} Z`;
  const targetY = getY(targetVal);

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((t) => {
          const y = padY + plotH * t;
          const labelVal = (maxVal - range * t).toFixed(0);
          return (
            <g key={t}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="currentColor" strokeOpacity="0.08" />
              <text x={padX - 6} y={y + 3} textAnchor="end" className="text-[10px] fill-slate-400 font-mono tabular-nums">
                {labelVal}
              </text>
            </g>
          );
        })}

        {/* Target line */}
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#059669"
          strokeDasharray="4 4"
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />
        <text x={width - padX} y={targetY - 5} textAnchor="end" className="text-[10px] fill-emerald-600 dark:fill-emerald-400 font-mono tabular-nums">
          Target {targetVal} {unit === 'imperial' ? 'lb' : 'kg'}
        </text>

        <path d={areaPath} fill="url(#weightAreaGrad)" />
        <path d={linePath} fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={getX(idx)} cy={getY(p.val)} r="4" className="fill-white dark:fill-slate-900 stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="2.5" />
            <text x={getX(idx)} y={height - 2} textAnchor="middle" className="text-[10px] fill-slate-500 dark:fill-slate-400">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const DualBarChart: React.FC<{
  data: { label: string; primary: number; secondary?: number }[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  goalLine?: number;
}> = ({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = 'bg-emerald-600 dark:bg-emerald-500',
  secondaryColor = 'bg-slate-300 dark:bg-slate-700',
  goalLine,
}) => {
  const maxVal = Math.max(
    goalLine || 0,
    ...data.map((d) => Math.max(d.primary, d.secondary || 0)),
    10
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-sm ${primaryColor}`} />
          {primaryLabel}
        </span>
        {secondaryLabel && (
          <span className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-sm ${secondaryColor}`} />
            {secondaryLabel}
          </span>
        )}
      </div>

      <div className="relative h-40 flex items-end justify-between gap-2 pt-4">
        {goalLine && goalLine > 0 && (
          <div
            className="absolute left-0 right-0 border-t border-dashed border-emerald-500/50 pointer-events-none"
            style={{ bottom: `${Math.min(100, (goalLine / maxVal) * 100)}%` }}
          />
        )}
        {data.map((d, idx) => {
          const h1 = Math.max(4, Math.round((d.primary / maxVal) * 100));
          const h2 = d.secondary !== undefined ? Math.max(4, Math.round((d.secondary / maxVal) * 100)) : 0;
          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
              <div className="w-full flex items-end justify-center gap-1 h-full">
                <div
                  title={`${d.label}: ${d.primary}`}
                  className={`w-3 sm:w-4 rounded-t-md transition-all ${primaryColor}`}
                  style={{ height: `${h1}%` }}
                />
                {d.secondary !== undefined && (
                  <div
                    title={`${d.label}: ${d.secondary}`}
                    className={`w-3 sm:w-4 rounded-t-md transition-all ${secondaryColor}`}
                    style={{ height: `${h2}%` }}
                  />
                )}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
