import React from 'react';

interface CalorieSummaryProps {
  data: {
    calories: {
      target: number;
      consumed: number;
      burned: number;
      remaining: number;
      net: number;
    };
  };
}

export default function CalorieSummaryCard({ data }: CalorieSummaryProps) {
  if (!data || !data.calories) {
    return (
      <div className="rounded-xl bg-slate-100 px-4 py-3 w-full animate-pulse flex items-center justify-between gap-4">
        <div className="h-4 bg-slate-200 rounded w-40"></div>
        <div className="h-4 bg-slate-200 rounded w-32"></div>
      </div>
    );
  }

  const { consumed, burned, net } = data.calories;
  const netCalories = typeof net === 'number' ? net : Math.max(0, consumed - burned);

  return (
    <div className="rounded-xl bg-slate-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3 w-full">
      <div className="flex items-center gap-2">
        {/* Material Symbol: local_fire_department */}
        <svg
          className="w-5 h-5 text-rose-600 shrink-0"
          viewBox="0 -960 960 960"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M240-400q0 52 21 98.5t60 81.5q-1-5-1-9v-9q0-32 12-60t35-51l113-111 113 111q23 23 35 51t12 60v9q0 4-1 9 39-35 60-81.5t21-98.5q0-50-18.5-94.5T648-574q-20 13-42 19.5t-45 6.5q-62 0-107.5-41T401-690q-39 33-69 68.5t-50.5 72Q261-513 250.5-475T240-400Zm240 52-57 56q-11 11-17 25t-6 29q0 32 23.5 55t56.5 23q33 0 56.5-23t23.5-55q0-16-6-29.5T537-292l-57-56Zm0-492v132q0 34 23.5 57t57.5 23q18 0 33.5-7.5T622-658l18-22q74 42 117 117t43 163q0 134-93 227T480-80q-134 0-227-93t-93-227q0-129 86.5-245T480-840Z" />
        </svg>
        <span className="text-sm text-slate-600">
          Kalori Terbakar:{' '}
          <strong className="font-semibold text-slate-900 tabular-nums">
            {Math.round(burned || 0).toLocaleString('id-ID')} kcal
          </strong>
        </span>
      </div>

      <span className="text-sm font-semibold text-indigo-700 tabular-nums">
        Kalori Netto: {Math.round(netCalories || 0).toLocaleString('id-ID')} kcal
      </span>
    </div>
  );
}