import { NavbarSkeleton, Skeleton } from './Skeleton';

export default function DashboardSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-10 sm:pb-12" aria-busy="true">
      <NavbarSkeleton />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* 1. Hero Welcome Banner + Date Switcher (Date di atas saat mobile, kanan saat desktop) */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 lg:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-6">
            {/* Date Selector Skeleton */}
            <div className="order-first md:order-last w-full md:w-auto md:self-start">
              <Skeleton className="h-11 sm:h-9 w-full md:w-64 rounded-xl sm:rounded-lg" />
            </div>

            {/* Greeting & Status Badge Skeleton */}
            <div className="order-last md:order-first flex flex-col items-start gap-2 sm:gap-3">
              <Skeleton className="h-6 w-36 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-7 sm:h-10 w-56 sm:w-80" />
                <Skeleton className="h-4 sm:h-5 w-44 sm:w-56" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Ringkasan Nutrisi Card */}
        <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
            <div className="space-y-1.5">
              <Skeleton className="h-5 sm:h-6 w-40" />
              <Skeleton className="h-3.5 sm:h-4 w-28" />
            </div>
            <Skeleton className="h-10 sm:h-9 w-full sm:w-44 rounded-xl" />
          </div>

          {/* Horizontal Calorie Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3.5 sm:h-4 w-32" />
              <Skeleton className="h-3.5 sm:h-4 w-28" />
            </div>
            <Skeleton className="h-2.5 sm:h-3 w-full rounded-full" />
          </div>

          {/* 3-Column Macro Cards Grid */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 sm:h-24 rounded-xl sm:rounded-2xl" />
            ))}
          </div>

          {/* CalorieSummaryCard Strip */}
          <Skeleton className="h-11 w-full rounded-xl" />
        </article>

        {/* 3. Catat Makanan Baru Quick Action Card */}
        <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4">
          <Skeleton className="h-5 sm:h-6 w-44" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
            <Skeleton className="h-16 sm:h-20 rounded-xl" />
            <Skeleton className="h-16 sm:h-20 rounded-xl" />
          </div>
        </article>

        {/* 4. Riwayat Makanan Hari Ini Card */}
        <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 sm:h-6 w-48" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <div className="flex flex-col gap-2.5 sm:gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 sm:h-16 rounded-xl" />
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}