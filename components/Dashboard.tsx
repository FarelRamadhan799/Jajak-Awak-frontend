'use client';
import { useEffect, useState, useRef } from 'react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '../lib/api';
import CalorieSummaryCard from '../components/CalorieSummaryCard';
import FoodScannerButton from '@/components/FoodScannerButton';
import { isAdmin } from '@/lib/auth';
import DashboardSkeleton from '@/components/DashboardSkeleton';
import Recommendations from '@/components/Recommendations';
import BrandLogo from '@/components/BrandLogo';
import {
  Drumstick,
  Droplet,
  Wheat,
  LayoutGrid,
  Dumbbell,
  TrendingUp,
  UserPen,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [summary, setSummary] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [itemToDelete, setItemToDelete] = useState<{ id: number; calories: number } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [scannedFood, setScannedFood] = useState<any | null>(null);
  const [scanLog, setScanLog] = useState({ amount_grams: 100, meal_type: 'sarapan' });
  const [isSavingScan, setIsSavingScan] = useState(false);
  const [showAdminButton, setShowAdminButton] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setShowAdminButton(isAdmin());
  }, []);

  const dateInputRef = useRef<HTMLInputElement>(null);
  const openDatePicker = () => {
    dateInputRef.current?.showPicker?.();
  };

  const hour = new Date().getHours();
  let greeting = 'Selamat Malam';
  if (hour < 11) greeting = 'Selamat Pagi';
  else if (hour < 15) greeting = 'Selamat Siang';
  else if (hour < 18) greeting = 'Selamat Sore';

  const changeDate = (days: number) => {
    const dateObj = new Date(selectedDate);
    dateObj.setDate(dateObj.getDate() + days);
    setSelectedDate(dateObj.toISOString().split('T')[0]);
  };

  const displayDate = new Date(selectedDate).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const displayDateMobile = new Date(selectedDate).toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  const fetchDaily = async () => {
    try {
      const [summaryRes, logsRes] = await Promise.all([
        api.get(`tracker/summary/?date=${selectedDate}`),
        api.get(`tracker/food-logs/?date=${selectedDate}`),
      ]);
      setSummary(summaryRes.data);
      const all = logsRes.data.results || logsRes.data || [];
      setLogs(all.filter((l: any) => l.date === selectedDate));
    } catch (err) {
      console.error(err);
      setError('Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  };
  
    const handleLogout = () => {
        setIsMobileMenuOpen(false);
        localStorage.clear();
        window.location.replace('/');
    };

    useEffect(() => {
        const token = localStorage.getItem('access');
        if (!token) return;
        fetchDaily();   
    }, [selectedDate]);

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
          <Link href="/login" className="block w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
            Login Kembali
          </Link>
        </div>
      </div>
    );
  }

  const isProfileComplete = summary?.is_profile_complete ?? false;


  const requestDelete = (logId: number, logCalories: number) => {
    setItemToDelete({ id: logId, calories: logCalories });
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);

    try {
      await api.delete(`tracker/food-logs/${itemToDelete.id}/`);
      setLogs((prevLogs) => prevLogs.filter((log) => log.id !== itemToDelete.id));
      await fetchDaily();
      toast.success('Berhasil menghapus data');
    } catch (err) {
      console.error('Gagal menghapus:', err);
      toast.error('Gagal menghapus data');
    } finally {
      setIsDeleting(false);
      setItemToDelete(null);
    }
  };

  const cancelDelete = () => {
    setItemToDelete(null);
  };

  const handleScanSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedFood) return;
    setIsSavingScan(true);

    try {
      const foodRes = await api.post('tracker/foods/', {
        name: scannedFood.product_name,
        serving_size_grams: scannedFood.serving_size_grams ?? 100,
        calories: Number(scannedFood.calories_per_100g).toFixed(2),
        protein: parseFloat(scannedFood.protein_per_100g),
        carbs: parseFloat(scannedFood.carbs_per_100g),
        fat: parseFloat(scannedFood.fat_per_100g),
        source: 'scan',
      });

      await api.post('tracker/food-logs/', {
        food_item: foodRes.data.id,
        amount_grams: scanLog.amount_grams,
        meal_type: scanLog.meal_type,
      });

      toast.success(`${scannedFood.product_name} berhasil dicatat!`);
      setScannedFood(null);

      const today = new Date().toISOString().split('T')[0];
      if (selectedDate !== today) setSelectedDate(today);
      else fetchDaily();
    } catch (err: any) {
      console.error(err.response?.data || err.message);
      toast.error('Gagal mencatat makanan. Periksa kembali data.');
    } finally {
      setIsSavingScan(false);
    }
  };

  const displayName = summary?.user_name || 'Manusia Sehat';

  const consumedKcal = Math.round(summary?.calories?.consumed || 0);
  const targetKcal = Math.round(summary?.calories?.target || 0);
  const remainingKcal = targetKcal - consumedKcal;
  const isOverCalories = remainingKcal < 0;

  const streakDays = Number(summary?.streak_days ?? summary?.streak ?? summary?.active_streak ?? 0);
  const statusBadgeText =
    streakDays > 0
      ? `${streakDays} Hari Konsisten`
      : logs.length > 0
      ? `${logs.length} Catatan Hari Ini`
      : 'Jurnal Nutrisi & Kebugaran';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased overflow-x-hidden pb-10 sm:pb-12">
      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand Mark */}
          <BrandLogo onClick={() => setIsMobileMenuOpen(false)} />

          {/* Desktop Navigation Links */}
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
              aria-label="Progress"
              title="Progress"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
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
              onClick={handleLogout}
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

        {/* Mobile Burger Backdrop & Dropdown Menu */}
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
                aria-current="page"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold bg-indigo-50 text-indigo-600 transition-colors"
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
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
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
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white active:bg-rose-600 active:text-white transition-colors text-left"
              >
                <LogOut className="w-5 h-5" />
                <span>Keluar</span>
              </button>
            </nav>
          </>
        )}
      </header>

      {/* Main Centered Dashboard Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* 1. Hero Welcome Banner Card + Date Navigation */}
        <section
          aria-label="Sambutan Pengguna"
          className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 lg:p-8 shadow-sm"
        >
          {/* Soft Ambient Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-sky-50 via-white to-emerald-50 opacity-80"
          />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-6">
            {/* Greeting & Status Badge (di bawah pada mobile, kiri pada desktop) */}
            <div className="order-last md:order-first flex flex-col items-start gap-2 sm:gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-white border border-slate-200 shadow-2xs">
                <svg
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0"
                  viewBox="0 -960 960 960"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M240-400q0 52 21 98.5t60 81.5q-1-5-1-9v-9q0-32 12-60t35-51l113-111 113 111q23 23 35 51t12 60v9q0 4-1 9 39-35 60-81.5t21-98.5q0-50-18.5-94.5T648-574q-20 13-42 19.5t-45 6.5q-62 0-107.5-41T401-690q-39 33-69 68.5t-50.5 72Q261-513 250.5-475T240-400Zm240 52-57 56q-11 11-17 25t-6 29q0 32 23.5 55t56.5 23q33 0 56.5-23t23.5-55q0-16-6-29.5T537-292l-57-56Zm0-492v132q0 34 23.5 57t57.5 23q18 0 33.5-7.5T622-658l18-22q74 42 117 117t43 163q0 134-93 227T480-80q-134 0-227-93t-93-227q0-129 86.5-245T480-840Z" />
                </svg>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600">
                  {statusBadgeText}
                </span>
              </span>

              <div className="flex flex-col gap-0.5 sm:gap-1 max-w-full">
                <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight break-words leading-snug">
                  {greeting},{' '}
                  <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600 bg-clip-text text-transparent">
                    {displayName}
                  </span>
                </h1>
                <p className="text-xs sm:text-base text-slate-600">
                  Tubuhmu adalah aset berharga.
                </p>
              </div>
            </div>

            {/* Date Selector (di atas pada mobile, kanan atas pada desktop) */}
            <div className="order-first md:order-last w-full md:w-auto flex items-center justify-between md:justify-end md:self-start md:-mt-1 gap-2 shrink-0">
              {!isToday && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                  className="inline-flex items-center px-3 py-2 sm:px-2.5 sm:py-1 rounded-xl sm:rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 active:bg-indigo-100 border border-indigo-200/70 text-xs font-semibold transition-colors shrink-0"
                >
                  Hari Ini
                </button>
              )}

              <div
                aria-label="Pemilih Tanggal"
                className="flex-1 md:flex-initial bg-white/95 border border-slate-200 rounded-xl sm:rounded-lg px-1.5 py-1 shadow-2xs flex items-center justify-between md:justify-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => changeDate(-1)}
                  aria-label="Sebelumnya"
                  title="Hari Sebelumnya"
                  className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 rounded-lg sm:rounded-md text-slate-500 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
                >
                  <svg className="w-4 h-4" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                    <path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" />
                  </svg>
                </button>

                <div className="relative min-w-0">
                  <button
                    type="button"
                    onClick={openDatePicker}
                    title="Pilih tanggal"
                    className="inline-flex items-center gap-1.5 px-2 py-1.5 sm:py-1 rounded-lg sm:rounded-md text-slate-900 hover:bg-slate-100 active:bg-slate-100 transition-colors max-w-full"
                  >
                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                      <path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-80h80v80h320v-80h80v80h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Z" />
                    </svg>
                    <span className="sm:hidden text-xs font-bold text-slate-900 capitalize truncate">
                      {displayDateMobile}
                    </span>
                    <span className="hidden sm:inline text-xs sm:text-sm font-bold text-slate-900 capitalize whitespace-nowrap">
                      {displayDate}
                    </span>
                  </button>

                  <input
                    type="date"
                    ref={dateInputRef}
                    value={selectedDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    className="absolute opacity-0 pointer-events-none w-0 h-0"
                    tabIndex={-1}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => changeDate(1)}
                  disabled={isToday}
                  aria-label="Selanjutnya"
                  title="Hari Berikutnya"
                  className={`inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 rounded-lg sm:rounded-md transition-colors shrink-0 ${
                    isToday
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-slate-500 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                    <path d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Peringatan Profil Kosong */}
        {!isProfileComplete && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-4 shadow-sm">
            <div className="flex items-start sm:items-center gap-3 sm:gap-4 text-amber-900">
              <div className="p-2.5 sm:p-3 bg-amber-100 text-amber-700 rounded-xl shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                  <path d="m40-120 440-760 440 760H40Zm138-80h604L480-720 178-200Zm302-40q17 0 28.5-11.5T520-280q0-17-11.5-28.5T480-320q-17 0-28.5 11.5T440-280q0 17 11.5 28.5T480-240Zm-40-120h80v-200h-80v200Zm40-100Z" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-lg">Profil Belum Lengkap!</h3>
                <p className="text-xs sm:text-sm text-amber-800/90 mt-0.5">
                  Silakan isi data fisik Anda untuk menghitung target kalori harian.
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className="w-full sm:w-auto text-center whitespace-nowrap px-5 py-2.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-700 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
            >
              Lengkapi Sekarang
            </Link>
          </div>
        )}

        {/* 2. Ringkasan Nutrisi Card + CalorieSummaryCard */}
        {summary && summary.calories && (
          <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-5">
            {/* Header & Remaining Calories */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center justify-between sm:block">
                <div className="flex flex-col gap-0.5">
                  <h2 className="text-base sm:text-xl font-bold text-slate-900">Ringkasan Nutrisi</h2>
                  <p className="text-xs sm:text-sm text-slate-500">Sisa kalori hari ini</p>
                </div>
              </div>

              <div className="flex items-baseline justify-between sm:justify-end gap-1.5 tabular-nums bg-slate-50 sm:bg-transparent px-3 py-2 sm:p-0 rounded-xl border border-slate-100 sm:border-0">
                <span className={`text-xl sm:text-3xl font-extrabold ${isOverCalories ? 'text-rose-600' : 'text-indigo-600'}`}>
                  {Math.abs(remainingKcal).toLocaleString('id-ID')} kcal
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-500">
                  {isOverCalories ? 'melebihi target' : 'tersisa'}
                </span>
              </div>
            </header>

            {/* Horizontal Calorie Progress Bar */}
            <div className="flex flex-col gap-1.5 sm:gap-2">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold tabular-nums">
                <span className="text-slate-900">{consumedKcal.toLocaleString('id-ID')} kcal dimakan</span>
                <span className="text-slate-500">Target: {targetKcal.toLocaleString('id-ID')} kcal</span>
              </div>
              <div className="w-full h-2.5 sm:h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    isOverCalories
                      ? 'bg-rose-600'
                      : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600'
                  }`}
                  style={{
                    width: `${Math.min((consumedKcal / (targetKcal || 1)) * 100, 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* 3-Column Macro Cards Grid */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 items-stretch">
              {/* Protein Card */}
              <div className="h-full rounded-xl sm:rounded-2xl bg-emerald-50 p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white text-emerald-600 shadow-2xs shrink-0">
                      <Drumstick className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                    </span>
                    <span className="text-xs sm:text-base font-semibold text-emerald-900 truncate">Protein</span>
                  </div>
                  <div className="tabular-nums leading-tight">
                    <span className="text-xs sm:text-sm font-extrabold sm:font-bold text-emerald-900">
                      {summary.macros.protein.consumed}g
                    </span>
                    <span className="text-[11px] sm:text-sm font-semibold sm:font-bold text-emerald-800/80">
                      {' '}/ {summary.macros.protein.target}g
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 sm:h-2 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                    style={{
                      width: `${Math.min((summary.macros.protein.consumed / (summary.macros.protein.target || 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Lemak Card */}
              <div className="h-full rounded-xl sm:rounded-2xl bg-rose-50 p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white text-rose-600 shadow-2xs shrink-0">
                      <Droplet className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                    </span>
                    <span className="text-xs sm:text-base font-semibold text-rose-900 truncate">Lemak</span>
                  </div>
                  <div className="tabular-nums leading-tight">
                    <span className="text-xs sm:text-sm font-extrabold sm:font-bold text-rose-900">
                      {summary.macros.fat.consumed}g
                    </span>
                    <span className="text-[11px] sm:text-sm font-semibold sm:font-bold text-rose-800/80">
                      {' '}/ {summary.macros.fat.target}g
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 sm:h-2 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full rounded-full bg-rose-600 transition-all duration-500"
                    style={{
                      width: `${Math.min((summary.macros.fat.consumed / (summary.macros.fat.target || 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Karbo Card */}
              <div className="h-full rounded-xl sm:rounded-2xl bg-sky-50 p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white text-sky-600 shadow-2xs shrink-0">
                      <Wheat className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                    </span>
                    <span className="text-xs sm:text-base font-semibold text-sky-900 truncate">Karbo</span>
                  </div>
                  <div className="tabular-nums leading-tight">
                    <span className="text-xs sm:text-sm font-extrabold sm:font-bold text-sky-900">
                      {summary.macros.carbs.consumed}g
                    </span>
                    <span className="text-[11px] sm:text-sm font-semibold sm:font-bold text-sky-800/80">
                      {' '}/ {summary.macros.carbs.target}g
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 sm:h-2 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-600 transition-all duration-500"
                    style={{
                      width: `${Math.min((summary.macros.carbs.consumed / (summary.macros.carbs.target || 1)) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Compact Net Calorie Burned Summary Strip (CalorieSummaryCard) */}
            <CalorieSummaryCard data={summary} />
          </article>
        )}

        {/* Rekomendasi Makanan & Latihan */}
        {isToday && <Recommendations onLogged={fetchDaily} />}

        {/* 3. Catat Makanan Baru Quick Action Card */}
        <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4">
          <header>
            <h2 className="text-base sm:text-xl font-bold text-slate-900">Catat Makanan Baru</h2>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 items-stretch">
            <Link
              href="/food"
              className="h-full flex items-center gap-3.5 sm:gap-4 bg-slate-50/60 sm:bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 hover:border-indigo-600 hover:bg-slate-50 active:scale-[0.99] transition-all group"
            >
              <span className="p-2.5 sm:p-3 bg-white text-indigo-600 rounded-xl shadow-xs border border-slate-100 group-hover:scale-105 transition-transform flex items-center justify-center shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                  <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
                </svg>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  Tambah Makanan
                </h3>
                <p className="text-xs sm:text-sm text-slate-500">Tambah untuk riwayat makanan</p>
              </div>
            </Link>

            <FoodScannerButton
              onResult={(food) => {
                setScanLog((p) => ({ ...p, amount_grams: food.serving_size_grams ?? 100 }));
                setScannedFood(food);
              }}
            />
          </div>
        </article>

        {/* 4. Riwayat Makanan Hari Ini Card */}
        <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4">
          <header className="flex items-center justify-between gap-3">
            <h2 className="text-base sm:text-xl font-bold text-slate-900">Riwayat Makanan Hari Ini</h2>
            <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold tabular-nums shrink-0">
              {logs.length} item
            </span>
          </header>

          {logs.length === 0 ? (
            <div className="text-center py-8 sm:py-10 px-4 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
              <p className="text-xs sm:text-base text-slate-500 font-medium">
                Belum ada makanan yang dicatat hari ini
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5 sm:gap-3">
              {logs.map((log, index) => {
                const foodName =
                  typeof log.food_item === 'object'
                    ? log.food_item.name
                    : log.food_name || `Makanan ID #${log.food_item}`;
                const protein =
                  log.total_protein ||
                  log.protein ||
                  (typeof log.food_item === 'object' ? log.food_item.protein : 0) ||
                  0;
                const carbs =
                  log.total_carbs ||
                  log.carbs ||
                  (typeof log.food_item === 'object' ? log.food_item.carbs : 0) ||
                  0;
                const fat =
                  log.total_fat ||
                  log.fat ||
                  (typeof log.food_item === 'object' ? log.food_item.fat : 0) ||
                  0;

                return (
                  <li
                    key={log.id ?? index}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 p-3.5 sm:px-4 sm:py-3.5 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-50 text-emerald-700 shrink-0 mt-0.5 sm:mt-0">
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                          <path d="M280-80v-366q-51-14-85.5-56T160-600v-280h80v280h40v-280h80v280h40v-280h80v280q0 56-34.5 98T360-446v366h-80Zm400 0v-320H560v-280q0-83 58.5-141.5T760-880v800h-80Z" />
                        </svg>
                      </span>

                      <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="text-sm sm:text-base font-semibold text-slate-900 capitalize line-clamp-2 sm:truncate">
                            {foodName}
                          </span>
                          <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] sm:text-xs font-semibold capitalize">
                            {log.meal_type}
                          </span>
                          <span className="text-xs font-medium text-slate-500 tabular-nums">
                            {log.amount_grams}g
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                            P: {Math.round(protein)}g
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                            K: {Math.round(carbs)}g
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                            L: {Math.round(fat)}g
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                      <span className="text-sm sm:text-lg font-bold text-slate-900 tabular-nums">
                        {Math.round(log.total_calories || 0)} Kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => requestDelete(log.id, log.total_calories || 0)}
                        aria-label={`Hapus ${foodName}`}
                        title="Hapus Catatan"
                        className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-xl text-rose-600 hover:bg-rose-100 active:bg-rose-100 transition-colors"
                      >
                        <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                          <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z" />
                        </svg>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </main>

      {/* Modal Konfirmasi Hapus */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 pb-8 sm:pb-6">
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
                <svg className="w-7 h-7" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                  <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900">Hapus Log Makanan?</h3>
              <p className="text-sm text-slate-500 mt-2">
                Log dengan total <b>{Math.round(itemToDelete.calories)} kcal</b> ini akan dihapus.
              </p>
            </div>

            <div className="flex gap-3 mt-6 sm:mt-8">
              <button
                type="button"
                onClick={cancelDelete}
                disabled={isDeleting}
                className="flex-1 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 active:bg-slate-200 transition-colors disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 py-3 rounded-xl font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-700 transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Menghapus...
                  </>
                ) : (
                  'Ya, Hapus'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Simpan Makanan Hasil Scan */}
      {scannedFood && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 w-full max-w-md p-6 pb-8 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setScannedFood(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
              </svg>
            </button>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2 pr-8">{scannedFood.product_name}</h2>
            <p className="text-sm text-slate-500 mb-1">
              {Math.round(scannedFood.calories_per_100g)} kcal / {Math.round(scannedFood.serving_size_grams)} gram
            </p>
            <p className="text-xs text-slate-500 mb-5 sm:mb-6 border-b border-slate-100 pb-4">
              P {scannedFood.protein_per_100g}g · K {scannedFood.carbs_per_100g}g · L {scannedFood.fat_per_100g}g
            </p>

            <form onSubmit={handleScanSave} className="space-y-4 sm:space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Waktu Makan</label>
                <select
                  value={scanLog.meal_type}
                  onChange={(e) => setScanLog({ ...scanLog, meal_type: e.target.value })}
                  className="w-full p-3.5 border text-base text-slate-800 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50"
                >
                  <option value="sarapan">Sarapan</option>
                  <option value="makan siang">Makan Siang</option>
                  <option value="makan malam">Makan Malam</option>
                  <option value="cemilan">Cemilan</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Berapa Gram yang Anda konsumsi?
                </label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="any"
                    value={scanLog.amount_grams}
                    onChange={(e) => setScanLog({ ...scanLog, amount_grams: Number(e.target.value) })}
                    className="w-full p-3.5 pr-16 border text-base sm:text-lg text-slate-800 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50 font-bold"
                    required
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400 font-semibold">
                    gram
                  </div>
                </div>
                <p className="text-xs text-indigo-600 mt-2 font-medium">
                  *Total kalori yang dicatat:{' '}
                  {Math.round(
                    (scanLog.amount_grams / (scannedFood.serving_size_grams || 100)) *
                      scannedFood.calories_per_100g
                  )}{' '}
                  kcal
                </p>
              </div>

              <button
                type="submit"
                disabled={isSavingScan}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition-colors disabled:opacity-70"
              >
                {isSavingScan ? 'Menyimpan...' : 'Simpan ke Jurnal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}