'use client';
import { useEffect, useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import api from '@/lib/api';
import { isAdmin } from '@/lib/auth';
import DashboardSkeleton from '@/components/DashboardSkeleton';
import BrandLogo from '@/components/BrandLogo';
import {
  LayoutGrid,
  Dumbbell,
  TrendingUp,
  UserPen,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Weight,
  ChartPie,
} from 'lucide-react';

const ResponsiveContainer = dynamic(() => import('recharts').then((mod) => mod.ResponsiveContainer), { ssr: false });
const Line = dynamic(() => import('recharts').then((mod) => mod.Line), { ssr: false });
const XAxis = dynamic(() => import('recharts').then((mod) => mod.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then((mod) => mod.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then((mod) => mod.CartesianGrid), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then((mod) => mod.Tooltip), { ssr: false });
const PieChart = dynamic(() => import('recharts').then((mod) => mod.PieChart), { ssr: false });
const Pie = dynamic(() => import('recharts').then((mod) => mod.Pie), { ssr: false });
const BarChart = dynamic(() => import('recharts').then((mod) => mod.BarChart), { ssr: false });
const Bar = dynamic(() => import('recharts').then((mod) => mod.Bar), { ssr: false });
const ComposedChart = dynamic(() => import('recharts').then((mod) => mod.ComposedChart), { ssr: false });
const Scatter = dynamic(() => import('recharts').then((mod) => mod.Scatter), { ssr: false });

interface WeightData {
  date: string;
  weight: number;
  trendWeight?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey: string;
    value: number;
  }>;
  label?: string;
}

export default function ProgressPage() {
  const [summary, setSummary] = useState<any>(null);
  const [workoutChartData, setWorkoutChartData] = useState<any[]>([]);
  const [weightChartData, setWeightChartData] = useState<WeightData[]>([]);
  const [calorieChartData, setCalorieChartData] = useState<any[]>([]);
  const [todayWeight, setTodayWeight] = useState('');
  const [weightDate, setWeightDate] = useState(new Date().toISOString().split('T')[0]);
  const [timeFilter, setTimeFilter] = useState('7D');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingWeight, setIsSubmittingWeight] = useState(false);
  const [error, setError] = useState('');
  const [showAdminButton, setShowAdminButton] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setShowAdminButton(isAdmin());
  }, []);

  const calculateMovingAverage = (data: WeightData[], period = 7) => {
    return data.map((item: WeightData, index: number, arr: WeightData[]) => {
      const startIdx = Math.max(0, index - period + 1);
      const windowData = arr.slice(startIdx, index + 1);
      const sum = windowData.reduce((acc, curr) => acc + curr.weight, 0);
      const avg = sum / windowData.length;

      return {
        ...item,
        trendWeight: Number(avg.toFixed(1)),
      };
    });
  };

  const processedChartData = useMemo(() => {
    if (weightChartData.length === 0) return [];
    const dataWithTrend = calculateMovingAverage(weightChartData);
    if (timeFilter === 'ALL') return dataWithTrend;

    const cutoffDate = new Date();
    if (timeFilter === '7D') cutoffDate.setDate(cutoffDate.getDate() - 7);
    else if (timeFilter === '1M') cutoffDate.setMonth(cutoffDate.getMonth() - 1);
    else if (timeFilter === '3M') cutoffDate.setMonth(cutoffDate.getMonth() - 3);

    return dataWithTrend.filter((d) => new Date(d.date) >= cutoffDate);
  }, [weightChartData, timeFilter]);

  const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
    if (active && payload && payload.length) {
      const weightData = payload.find((p) => p.dataKey === 'weight');
      const trendData = payload.find((p) => p.dataKey === 'trendWeight');

      return (
        <div className="bg-white p-3 rounded-xl shadow-lg border border-slate-200 text-xs sm:text-sm">
          <p className="font-bold text-slate-800 mb-1.5">{label}</p>
          {weightData && (
            <p className="flex justify-between gap-4">
              <span className="text-slate-500">Timbangan Asli:</span>
              <span className="font-semibold text-slate-900 tabular-nums">{weightData.value} kg</span>
            </p>
          )}
          {trendData && (
            <p className="flex justify-between gap-4 mt-1">
              <span className="text-blue-600 font-medium">Tren Rata-rata:</span>
              <span className="font-bold text-blue-600 tabular-nums">{trendData.value} kg</span>
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  const fetchAnalytics = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [summaryRes, volRes, weightRes, calRes] = await Promise.all([
        api.get(`tracker/summary/?date=${today}`),
        api.get('tracker/history/workout-volume/'),
        api.get('tracker/weight-trend/'),
        api.get('tracker/history/calorie-trend/'),
      ]);
      setSummary(summaryRes.data);
      setWorkoutChartData(volRes.data || []);
      setWeightChartData(weightRes.data || []);
      setCalorieChartData(calRes.data || []);
    } catch (err) {
      console.error(err);
      setError('Gagal memuat data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access');
    if (!token) {
      window.location.replace('/login');
      return;
    }
    fetchAnalytics();
  }, []);

  const handleWeightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!todayWeight) return;
    setIsSubmittingWeight(true);

    try {
      await api.post('tracker/weight-trend/', {
        weight: parseFloat(todayWeight),
        date: weightDate,
      });
      toast.success('Berat badan berhasil dicatat');
      setTodayWeight('');

      const [weightRes, summaryRes] = await Promise.all([
        api.get('tracker/weight-trend/'),
        api.get('tracker/summary/'),
      ]);
      setWeightChartData(weightRes.data || []);
      setSummary(summaryRes.data);
    } catch (err) {
      console.error(err);
      toast.error('Gagal mencatat berat badan');
    } finally {
      setIsSubmittingWeight(false);
    }
  };

  if (isLoading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm text-center max-w-sm w-full">
          <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-slate-600 mb-6">{error}</p>
          <Link
            href="/login"
            className="block w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Login Kembali
          </Link>
        </div>
      </div>
    );
  }

  // Data Ringkasan Makro Hari Ini
  const proteinConsumed = Math.round(summary?.macros?.protein?.consumed || 0);
  const carbsConsumed = Math.round(summary?.macros?.carbs?.consumed || 0);
  const fatConsumed = Math.round(summary?.macros?.fat?.consumed || 0);
  const totalMacros = proteinConsumed + carbsConsumed + fatConsumed;
  const consumedCalories = Math.round(summary?.calories?.consumed || 0);
  const targetCalories = Math.round(summary?.calories?.target || 0);

  // Berat badan terbaru
  const latestWeight =
    weightChartData.length > 0 ? weightChartData[weightChartData.length - 1].weight : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased overflow-x-hidden pb-10 sm:pb-12">
      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand Mark */}
          <BrandLogo onClick={() => setIsMobileMenuOpen(false)} />

          {/* Desktop Navigation Links (Sembunyi di mobile dengan hidden sm:flex) */}
          <nav aria-label="Navigasi Utama" className="hidden sm:flex items-center gap-2 min-w-0">
            {showAdminButton && (
              <Link
                href="/admin"
                aria-label="Admin"
                title="Admin"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold bg-slate-800 text-white hover:bg-slate-700 transition-colors"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Admin</span>
              </Link>
            )}

            <Link
              href="/"
              aria-label="Dashboard"
              title="Dashboard"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <LayoutGrid className="w-5 h-5" />
              <span>Dashboard</span>
            </Link>

            <Link
              href="/workout"
              aria-label="Latihan"
              title="Latihan"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <Dumbbell className="w-5 h-5" />
              <span>Latihan</span>
            </Link>

            <Link
              href="/progress"
              aria-current="page"
              aria-label="Progress"
              title="Progress"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-slate-100 text-indigo-600 transition-colors"
            >
              <TrendingUp className="w-5 h-5" />
              <span>Progress</span>
            </Link>

            <Link
              href="/profile"
              aria-label="Profile"
              title="Profile"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <UserPen className="w-5 h-5" />
              <span>Profile</span>
            </Link>

            <button
              type="button"
              aria-label="Keluar"
              title="Keluar"
              onClick={() => {
                localStorage.clear();
                window.location.replace('/login');
              }}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-rose-100 text-rose-800 hover:bg-rose-600 hover:text-white transition-colors ml-1 shrink-0"
            >
              <LogOut className="w-5 h-5" />
              <span>Keluar</span>
            </button>
          </nav>

          {/* Mobile Burger Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={isMobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Burger Backdrop & Dropdown Menu (Tanpa tombol Admin) */}
        {isMobileMenuOpen && (
          <>
            <div
              onClick={() => setIsMobileMenuOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 top-14 bg-slate-900/25 backdrop-blur-[1px] z-30 sm:hidden"
            />
            <nav
              id="mobile-nav-menu"
              aria-label="Navigasi Mobile"
              className="relative z-40 sm:hidden bg-white border-t border-slate-100 px-3 pt-2.5 pb-4 shadow-xl flex flex-col gap-1"
            >
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <LayoutGrid className="w-5 h-5" />
                <span>Dashboard</span>
              </Link>

              <Link
                href="/workout"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <Dumbbell className="w-5 h-5" />
                <span>Latihan</span>
              </Link>

              <Link
                href="/progress"
                aria-current="page"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold bg-indigo-50 text-indigo-600 transition-colors"
              >
                <TrendingUp className="w-5 h-5" />
                <span>Progress</span>
              </Link>

              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <UserPen className="w-5 h-5" />
                <span>Profile</span>
              </Link>

              <div className="my-1.5 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  localStorage.clear();
                  window.location.replace('/login');
                }}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white active:bg-rose-600 active:text-white transition-colors text-left"
              >
                <LogOut className="w-5 h-5" />
                <span>Keluar</span>
              </button>
            </nav>
          </>
        )}
      </header>

      {/* Main Centered Analytics Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* Page Header */}
        <section aria-label="Judul Halaman" className="flex flex-col gap-1">
          <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            Progress &amp; Analitik Tubuh
          </h1>
          <p className="text-xs sm:text-base text-slate-600">
            Pantau perkembangan berat badan, rasio nutrisi, dan konsistensi latihan Anda
          </p>
        </section>

        {/* Balanced 2x2 Analytics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
          {/* 1. Top-Left Card: Rasio Makronutrisi */}
          <article className="h-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-4 sm:gap-5">
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ChartPie className="h-5 w-5" />
                </div>
                <div className="flex flex-col gap-0.5 sm:gap-1">
                  <h2 className="text-base sm:text-xl font-bold text-slate-900">Rasio Makronutrisi</h2>
                  <p className="text-xs sm:text-sm text-slate-500">Distribusi makronutrisi harian</p>
                </div>
              </div>
              <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
                {consumedCalories.toLocaleString('id-ID')} kcal
              </span>
            </header>

            {totalMacros === 0 ? (
              <div className="flex-1 min-h-[200px] sm:min-h-[250px] flex items-center justify-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 p-5 sm:p-6">
                <div className="text-center">
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Catat makanan hari ini untuk melihat rasio makronutrisi
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative flex-1 min-h-[220px] sm:min-h-[250px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Protein', value: proteinConsumed, fill: '#059669' },
                        { name: 'Karbo', value: carbsConsumed, fill: '#0284C7' },
                        { name: 'Lemak', value: fatConsumed, fill: '#E11D48' },
                      ].filter((item) => item.value > 0)}
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    />
                    <Tooltip
                      formatter={(value: any) => [`${value}g`, 'Dikonsumsi']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Centered Labels inside Donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
                    {totalMacros}g
                  </span>
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-500">Total Makro</span>
                </div>
              </div>
            )}

            {/* Bottom Circle Legend */}
            <footer className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-3 sm:pt-4 border-t border-slate-200">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 tabular-nums">
                  Protein {proteinConsumed}g
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-sky-600 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 tabular-nums">
                  Karbo {carbsConsumed}g
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-600 shrink-0" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-semibold text-slate-800 tabular-nums">
                  Lemak {fatConsumed}g
                </span>
              </div>
            </footer>
          </article>

          {/* 2. Top-Right Card: Trend Berat Badan */}
          <article className="h-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-3.5 sm:gap-4">
            <header className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <span className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-sky-50 text-sky-800 shrink-0">
                    <Weight className="w-5 h-5" />
                  </span>
                  <h2 className="text-base sm:text-xl font-bold text-slate-900 truncate">Trend Berat Badan</h2>
                </div>

                {latestWeight !== null && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
                    {latestWeight} kg
                  </span>
                )}
              </div>

              {/* Compact Quick-Log Form (Grid rapi di mobile, inline di desktop) */}
              <form
                onSubmit={handleWeightSubmit}
                className="grid grid-cols-12 sm:flex sm:items-center gap-2"
              >
                <input
                  type="date"
                  value={weightDate}
                  max={new Date().toLocaleDateString('en-CA')}
                  onChange={(e) => setWeightDate(e.target.value)}
                  aria-label="Tanggal berat badan"
                  className="col-span-7 sm:flex-1 sm:min-w-[130px] rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 sm:py-1.5 text-base sm:text-sm text-slate-900 focus:border-blue-600 focus:bg-white outline-none transition-colors"
                  required
                />
                <div className="col-span-5 relative sm:w-28 shrink-0">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min="20"
                    max="300"
                    value={todayWeight}
                    onChange={(e) => setTodayWeight(e.target.value)}
                    placeholder="70.0"
                    aria-label="Berat badan dalam kg"
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 pl-3 pr-8 py-2.5 sm:py-1.5 text-base sm:text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white outline-none transition-colors"
                    required
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                    kg
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingWeight}
                  className="col-span-12 sm:w-auto inline-flex items-center justify-center px-4 py-2.5 sm:py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold hover:opacity-95 active:scale-[0.99] transition-all shrink-0 disabled:opacity-60"
                >
                  {isSubmittingWeight ? 'Menyimpan...' : 'Catat'}
                </button>
              </form>

              {/* Segmented Time Filter Pills */}
              {weightChartData.length > 0 && (
                <div
                  role="tablist"
                  aria-label="Rentang waktu berat badan"
                  className="w-full sm:w-auto grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-xl sm:rounded-full bg-slate-100 sm:self-start"
                >
                  {[
                    { key: '7D', label: '7 Hari' },
                    { key: '1M', label: '1 Bulan' },
                    { key: '3M', label: '3 Bulan' },
                    { key: 'ALL', label: 'Semua' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={timeFilter === item.key}
                      onClick={() => setTimeFilter(item.key)}
                      className={`px-2 sm:px-3 py-1.5 sm:py-1 rounded-lg sm:rounded-full text-xs font-semibold text-center whitespace-nowrap transition-colors ${
                        timeFilter === item.key
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </header>

            {/* Chart Body */}
            {processedChartData.length > 0 ? (
              <div className="flex-1 min-h-[200px] sm:min-h-[210px] w-full min-w-0 flex flex-col justify-center">
                <ResponsiveContainer width="100%" height={205}>
                  <ComposedChart data={processedChartData} margin={{ top: 10, right: 8, bottom: 0, left: -24 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                      tickFormatter={(val) => {
                        const date = new Date(val);
                        return `${date.getDate()} ${date.toLocaleString('id-ID', { month: 'short' })}`;
                      }}
                    />
                    <YAxis
                      domain={['dataMin - 1', 'dataMax + 1']}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Scatter dataKey="weight" fill="#94A3B8" fillOpacity={0.75} line={false} shape="circle" />
                    <Line
                      type="monotone"
                      dataKey="trendWeight"
                      stroke="#2563EB"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6, fill: '#2563EB', strokeWidth: 2, stroke: '#FFFFFF' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 min-h-[190px] sm:min-h-[210px] flex items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 p-5 sm:p-6">
                <div className="text-center">
                  <p className="text-xs sm:text-sm text-slate-600 font-medium">Belum ada data berat badan.</p>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                    Catat berat badan Anda di atas untuk melihat tren.
                  </p>
                </div>
              </div>
            )}

            {/* Bottom Legend */}
            <footer className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-600">Berat Harian Asli</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-4 h-1 rounded-full bg-blue-600 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-600">Tren Rata-rata</span>
              </div>
            </footer>
          </article>

          {/* 3. Bottom-Left Card: Volume Latihan (7 Hari Terakhir) */}
          <article className="h-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-3.5 sm:gap-4">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <span className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 text-orange-500 shrink-0">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                    <path d="m826-585-56-56 30-31-128-128-31 30-57-57 30-31q23-23 57-22.5t57 23.5l129 129q23 23 23 56.5T857-615l-31 30ZM346-104q-23 23-56.5 23T233-104L104-233q-23-23-23-56.5t23-56.5l30-30 57 57-31 30 129 129 30-31 57 57-30 31Zm397-336 57-57-303-303-57 57 303 303ZM463-160l57-58-302-302-58 57 303 303Zm-6-234 110-109-64-64-109 110 63 63Zm63 290q-23 23-57 23t-57-23L104-406q-23-23-23-57t23-57l57-57q23-23 56.5-23t56.5 23l63 63 110-110-63-62q-23-23-23-57t23-57l57-57q23-23 57-23t57 23l302 303q23 23 23 57t-23 57l-57 57q-23 23-56.5 23T644-383l-63-63-110 109 63 64q23 23 23 56.5T534-160l-57 56Z" />
                  </svg>
                </span>
                <h2 className="text-base sm:text-xl font-bold text-slate-900 leading-snug">
                  Volume Latihan (7 Hari Terakhir)
                </h2>
              </div>
            </header>

            {workoutChartData.length > 0 ? (
              <div className="flex-1 w-full min-w-0 flex flex-col justify-center min-h-[210px] sm:min-h-[240px]">
                <ResponsiveContainer width="100%" height={225}>
                  <BarChart data={workoutChartData} margin={{ top: 10, right: 8, bottom: 0, left: -22 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                    />
                    <Tooltip
                      formatter={(value: any) => [`${Number(value).toLocaleString('id-ID')} kg`, 'Total Volume']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
                      }}
                      labelStyle={{ fontWeight: 'bold', color: '#0F172A' }}
                      cursor={{ fill: '#F8FAFC' }}
                    />
                    <Bar dataKey="volume" fill="#F97316" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 min-h-[200px] sm:min-h-[240px] flex items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 p-5 sm:p-6 text-center">
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Belum ada data latihan dalam 7 hari terakhir
                </p>
              </div>
            )}

            <footer className="pt-3 border-t border-slate-200">
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
                Volume dihitung dari: Set x Repetisi x Beban (kg)
              </p>
            </footer>
          </article>

          {/* 4. Bottom-Right Card: Konsumsi Kalori (7 Hari) */}
          <article className="h-full bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col justify-between gap-3.5 sm:gap-4">
            <header className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 sm:gap-2.5 min-w-0">
                <span className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-50 text-rose-600 shrink-0 mt-0.5">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                    <path d="M240-400q0 52 21 98.5t60 81.5q-1-5-1-9v-9q0-32 12-60t35-51l113-111 113 111q23 23 35 51t12 60v9q0 4-1 9 39-35 60-81.5t21-98.5q0-50-18.5-94.5T648-574q-20 13-42 19.5t-45 6.5q-62 0-107.5-41T401-690q-39 33-69 68.5t-50.5 72Q261-513 250.5-475T240-400Zm240 52-57 56q-11 11-17 25t-6 29q0 32 23.5 55t56.5 23q33 0 56.5-23t23.5-55q0-16-6-29.5T537-292l-57-56Zm0-492v132q0 34 23.5 57t57.5 23q18 0 33.5-7.5T622-658l18-22q74 42 117 117t43 163q0 134-93 227T480-80q-134 0-227-93t-93-227q0-129 86.5-245T480-840Z" />
                  </svg>
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <h2 className="text-base sm:text-xl font-bold text-slate-900 leading-snug">
                    Konsumsi Kalori (7 Hari)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">Pantau konsistensi Anda</p>
                </div>
              </div>
            </header>

            {calorieChartData.length > 0 ? (
              <div className="flex-1 w-full min-w-0 flex flex-col justify-center min-h-[210px] sm:min-h-[240px]">
                <ResponsiveContainer width="100%" height={225}>
                  <ComposedChart data={calorieChartData} margin={{ top: 10, right: 8, bottom: 0, left: -22 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 10 }}
                    />
                    <Tooltip
                      formatter={(value: any, name: any) => [
                        `${Number(value).toLocaleString('id-ID')} kcal`,
                        name === 'consumed' ? 'Dikonsumsi' : 'Target',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.08)',
                      }}
                    />
                    <Bar dataKey="consumed" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={28} />
                    <Line
                      type="step"
                      dataKey="target"
                      name="Target"
                      stroke="#E11D48"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      dot={false}
                      activeDot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 min-h-[200px] sm:min-h-[240px] flex items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 p-5 sm:p-6 text-center">
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Belum ada riwayat konsumsi kalori 7 hari terakhir
                </p>
              </div>
            )}

            {/* Bottom Legend */}
            <footer className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-3 h-3 rounded-sm bg-emerald-600 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-600">Kalori Dikonsumsi</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="w-4 border-t-2 border-dashed border-rose-600 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-600 tabular-nums">
                  {targetCalories > 0
                    ? `Target Harian (${targetCalories.toLocaleString('id-ID')} kcal)`
                    : 'Target Harian'}
                </span>
              </div>
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
}