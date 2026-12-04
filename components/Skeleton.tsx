export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-slate-200/80 rounded-lg ${className}`} aria-hidden="true" />;
}

export function NavbarSkeleton() {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
        {/* Brand Mark */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Skeleton className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl" />
          <Skeleton className="h-5 sm:h-6 w-28 sm:w-32" />
        </div>

        {/* Desktop Navigation Links */}
        <div className="hidden sm:flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
          <Skeleton className="h-9 w-20 rounded-xl" />
        </div>

        {/* Mobile Burger Button */}
        <Skeleton className="sm:hidden w-10 h-10 rounded-xl" />
      </div>
    </header>
  );
}

export function WorkoutSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-10 sm:pb-12" aria-busy="true">
      <NavbarSkeleton />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2.5">
            <Skeleton className="h-7 sm:h-9 w-36 sm:w-44" />
            <Skeleton className="h-7 w-32 sm:w-44 rounded-full" />
          </div>
          <Skeleton className="h-9 w-full sm:w-64 rounded-xl sm:rounded-full" />
        </div>

        {/* 2-Column Desktop Grid (7/12 Left + 5/12 Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
          {/* Left Column: Catat Latihan */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-4">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl" />
              <Skeleton className="h-6 w-36" />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-hidden">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-8 w-16 rounded-full shrink-0" />
              ))}
            </div>

            {/* Search Input */}
            <Skeleton className="h-11 sm:h-10 w-full rounded-xl" />

            {/* Exercise List */}
            <div className="flex flex-col gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl" />
              ))}
            </div>

            {/* 3-Column Form Inputs */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-3 border-t border-slate-200">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3.5 w-12" />
                  <Skeleton className="h-11 sm:h-10 w-full rounded-xl" />
                </div>
              ))}
            </div>

            {/* Submit CTA */}
            <Skeleton className="h-12 sm:h-11 w-full rounded-xl" />
          </div>

          {/* Right Column: Panduan Gerakan + Pelacak Progres */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 sm:gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-32 sm:aspect-video w-full rounded-xl" />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          </div>
        </div>

        {/* Bottom Section: Riwayat Hari Ini */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-20 sm:h-16 w-full rounded-xl" />
          ))}
        </div>
      </main>
    </div>
  );
}

export function ProgressSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 pb-10 sm:pb-12" aria-busy="true">
      <NavbarSkeleton />

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* Page Header */}
        <div className="space-y-1.5">
          <Skeleton className="h-7 sm:h-10 w-64 sm:w-80" />
          <Skeleton className="h-4 w-72 sm:w-96 max-w-full" />
        </div>

        {/* 2x2 Analytics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
          {/* Card 1: Rasio Makronutrisi */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-4 w-36" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="py-4 flex justify-center">
              <Skeleton className="w-44 h-44 rounded-full" />
            </div>
            <div className="flex justify-center gap-4 pt-3 border-t border-slate-200">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>

          {/* Card 2: Trend Berat Badan */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-3.5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <div className="grid grid-cols-12 sm:flex gap-2">
                <Skeleton className="col-span-7 sm:flex-1 h-10 sm:h-9 rounded-xl" />
                <Skeleton className="col-span-5 sm:w-28 h-10 sm:h-9 rounded-xl" />
                <Skeleton className="col-span-12 sm:w-20 h-10 sm:h-9 rounded-xl" />
              </div>
              <Skeleton className="h-8 w-full sm:w-64 rounded-xl sm:rounded-full" />
            </div>
            <Skeleton className="h-48 w-full rounded-2xl" />
            <div className="flex justify-center gap-4 pt-3 border-t border-slate-200">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>

          {/* Card 3: Volume Latihan */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-3.5">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-52 w-full rounded-2xl" />
            <div className="pt-3 border-t border-slate-200">
              <Skeleton className="h-3.5 w-60" />
            </div>
          </div>

          {/* Card 4: Konsumsi Kalori */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-3.5">
            <div className="space-y-1.5">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-52 w-full rounded-2xl" />
            <div className="flex justify-center gap-4 pt-3 border-t border-slate-200">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" aria-busy="true">
      <div className="bg-slate-50 px-3 sm:px-4 py-3 flex gap-3 sm:gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-3 sm:px-4 py-3.5 sm:py-4 flex gap-3 sm:gap-4 items-center">
            {Array.from({ length: cols }).map((_, c) => (
              <Skeleton key={c} className={`h-4 flex-1 ${c === 0 ? 'max-w-48' : ''}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FoodCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3 sm:space-y-4" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
        >
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <div className="flex gap-1.5 sm:gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          </div>
          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-10 sm:h-9 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="p-4 sm:p-8 space-y-6 sm:space-y-8" aria-busy="true">
      <div className="grid grid-cols-1 gap-6 sm:gap-8">
        <div className="space-y-4">
          <Skeleton className="h-4 w-40" />
          <div>
            <Skeleton className="h-4 w-16 mb-2" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>

        <div className="space-y-5 sm:space-y-6 pt-5 sm:pt-6 border-t border-slate-200">
          <Skeleton className="h-4 w-28" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <div>
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          </div>

          <Skeleton className="h-20 rounded-xl" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <div>
              <Skeleton className="h-4 w-14 mb-2" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <div>
              <Skeleton className="h-4 w-16 mb-2" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <div>
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          </div>

          <div className="space-y-4 pt-5 sm:pt-6 border-t border-slate-200">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>

      <div className="pt-5 sm:pt-6 border-t border-slate-200">
        <Skeleton className="h-12 sm:h-14 w-full rounded-xl" />
      </div>
    </div>
  );
}