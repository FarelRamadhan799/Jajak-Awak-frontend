'use client';
import { useEffect, useRef, useState, useMemo } from 'react';
import toast from 'react-hot-toast';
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
} from 'lucide-react';

const CATEGORY_MAP: Record<string, string> = {
  all: 'Semua',
  chest: 'Dada',
  back: 'Punggung',
  shoulders: 'Bahu',
  arms: 'Lengan',
  legs: 'Kaki',
  glutes: 'Bokong',
  core: 'Core',
  cardio: 'Kardio',
};

const CATEGORIES = [
  { value: 'all', label: 'Semua' },
  { value: 'chest', label: 'Dada' },
  { value: 'back', label: 'Punggung' },
  { value: 'shoulders', label: 'Bahu' },
  { value: 'arms', label: 'Lengan' },
  { value: 'legs', label: 'Kaki' },
  { value: 'glutes', label: 'Bokong' },
  { value: 'core', label: 'Core' },
  { value: 'cardio', label: 'Kardio' },
];

function formatCategoryLabel(cat?: string): string {
  if (!cat) return 'Umum';
  const key = cat.toLowerCase();
  return CATEGORY_MAP[key] || cat.charAt(0).toUpperCase() + cat.slice(1);
}

// Helper deteksi kardio berbasis jarak (flag has_distance dari DB + fallback nama/external_id)
function isDistanceBasedCardio(exercise: any): boolean {
  if (!exercise || exercise.category !== 'cardio') return false;
  if (typeof exercise.has_distance === 'boolean' && exercise.has_distance) return true;

  const ext = String(exercise.external_id || '').toLowerCase();
  const name = String(exercise.name || '').toLowerCase();

  const distancePrefixes = ['spinning_bike_', 'cardio_equipment_'];
  const distanceExact = [
    'bodyweight_sprinting',
    'sandbag_run',
    'partner_resistance_sprint',
    'partner_piggyback_run',
  ];

  if (distancePrefixes.some((p) => ext.startsWith(p)) || distanceExact.includes(ext)) {
    return true;
  }

  return /\b(jogging|jog|running|run|lari|cycling|cycle|bike|sepeda|sprint|walk|jalan|swim|renang|treadmill|marathon|hike|hiking)\b/.test(
    name
  );
}

export default function WorkoutPage() {
  const gpxInputRef = useRef<HTMLInputElement>(null);

  const [exerciseResults, setExerciseResults] = useState<any[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [exerciseCategory, setExerciseCategory] = useState('all');
  const [isSearchingEx, setIsSearchingEx] = useState(false);
  const [pickedExercise, setPickedExercise] = useState<any | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdminButton, setShowAdminButton] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // State latihan beban (strength)
  const [selectedExercise, setSelectedExercise] = useState('');
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('0');

  // State khusus kardio & GPX
  const [customExerciseName, setCustomExerciseName] = useState('');
  const [duration, setDuration] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [manualCalories, setManualCalories] = useState('');
  const [isParsingGpx, setIsParsingGpx] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State riwayat progres per gerakan
  const [exerciseHistory, setExerciseHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [selectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [lastRecord, setLastRecord] = useState<any>(null);

  useEffect(() => {
    setShowAdminButton(isAdmin());
  }, []);

  // Penentuan mode tampilan form (Beban vs Kardio Jarak vs Kardio Non-Jarak)
  const isCardioMode = pickedExercise?.category === 'cardio' || exerciseCategory === 'cardio';
  const needsDistance = pickedExercise
    ? isDistanceBasedCardio(pickedExercise) || Number(distanceKm) > 0
    : isCardioMode;

  const formattedToday = useMemo(() => {
    try {
      return new Date(selectedDate).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return selectedDate;
    }
  }, [selectedDate]);

  const formattedTodayMobile = useMemo(() => {
    try {
      return new Date(selectedDate).toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return selectedDate;
    }
  }, [selectedDate]);

  // Ringkasan header dinamis (Total latihan, Volume Beban, & Kalori Kardio Terbakar)
  const todayStats = useMemo(() => {
    let totalVolume = 0;
    let totalCardioCalories = 0;

    logs.forEach((log) => {
      const isCardioLog =
        log.category === 'cardio' || log.exercise_detail?.category === 'cardio';
      if (isCardioLog) {
        totalCardioCalories += Number(log.calories_burned || log.manual_calories || 0);
      } else {
        const s = Number(log.sets || 0);
        const r = Number(log.reps || 0);
        const w = Number(log.weight_kg || 0);
        totalVolume += s * r * w;
      }
    });

    return {
      count: logs.length,
      totalVolume,
      totalCardioCalories,
    };
  }, [logs]);

  const fetchExerciseHistory = async (exercise: any) => {
    const exerciseId = exercise?.id;
    if (!exerciseId) return;

    setIsLoadingHistory(true);
    try {
      const response = await api.get(`tracker/workout-logs/history/${exerciseId}/`);
      const raw = response.data;
      let list: any[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.results)
          ? raw.results
          : Array.isArray(raw?.history)
            ? raw.history
            : [];

      // Fallback: jika endpoint history kosong (mis. karena ID gerakan duplikat), cari dari workout-logs 7 hari terakhir
      if (list.length === 0) {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const minDate = sevenDaysAgo.toISOString().split('T')[0];

        const fallbackRes = await api.get(`tracker/workout-logs/?exercise=${exerciseId}`);
        const fallbackRaw = fallbackRes.data?.results || fallbackRes.data || [];
        const targetName = String(exercise.name || '').trim().toLowerCase();

        list = fallbackRaw
          .filter((log: any) => {
            const logExId = String(log.exercise?.id ?? log.exercise ?? '');
            const logExName = String(log.exercise_name || log.exercise_detail?.name || '')
              .trim()
              .toLowerCase();
            const isSameExercise =
              logExId === String(exerciseId) || (targetName && logExName === targetName);
            return isSameExercise && (!log.date || log.date >= minDate);
          })
          .slice(0, 7);
      }

      setExerciseHistory(list);
      setLastRecord(list.length > 0 ? list[0] : null);
    } catch (err) {
      console.error('Gagal mengambil riwayat:', err);
      setExerciseHistory([]);
      setLastRecord(null);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (pickedExercise) {
      fetchExerciseHistory(pickedExercise);
    } else {
      setExerciseHistory([]);
      setLastRecord(null);
    }
  }, [pickedExercise]);

  useEffect(() => {
    if (selectedExercise) {
      fetchExerciseHistory(selectedExercise);
    } else {
      setExerciseHistory([]);
      setLastRecord(null);
    }
  }, [selectedExercise]);

  useEffect(() => {
    const token = localStorage.getItem('access');
    if (!token) {
      window.location.replace('/login');
      return;
    }
    fetchData();
  }, [selectedDate]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const logsRes = await api.get(`tracker/workout-logs/?date=${selectedDate}`);
      const allLogs = logsRes.data.results || logsRes.data || [];
      const targetLogs = allLogs.filter((log: any) => log.date === selectedDate);
      setLogs(targetLogs);
    } catch (err) {
      console.error('Error: ', err);
      setError('Gagal memuat data latihan');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(async () => {
      setIsSearchingEx(true);
      try {
        const params = new URLSearchParams();
        if (exerciseSearch.trim()) params.set('search', exerciseSearch.trim());
        if (exerciseCategory && exerciseCategory !== 'all') {
          params.set('category', exerciseCategory);
        }
        const res = await api.get(`tracker/exercise/?${params.toString()}`);
        const list = res.data.results || res.data || [];
        setExerciseResults(list);
      } catch (err) {
        console.error('Gagal mencari gerakan: ', err);
      } finally {
        setIsSearchingEx(false);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [exerciseSearch, exerciseCategory]);

  const handleGpxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setIsParsingGpx(true);
    const toastId = toast.loading('Membaca file .GPX...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await api.post('tracker/workouts/parse-gpx/', formData);
      const data = res.data;

      setExerciseCategory('cardio');
      setPickedExercise(null);
      setSelectedExercise('');
      setCustomExerciseName(data.name || 'Jogging / Lari');
      setDuration(data.duration_minutes ? String(data.duration_minutes) : '');
      setDistanceKm(data.distance_km ? String(data.distance_km) : '');
      setManualCalories(data.estimated_calories ? String(data.estimated_calories) : '');

      toast.success('Data GPX berhasil dimuat! Periksa kembali sebelum menyimpan.', { id: toastId });
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Gagal membaca file .GPX.', { id: toastId });
    } finally {
      setIsParsingGpx(false);
    }
  };

  const handleSelectExercise = (ex: any) => {
    setPickedExercise(ex);
    setSelectedExercise(String(ex.id));
    setCustomExerciseName('');

    if (ex.category === 'cardio') {
      if (isDistanceBasedCardio(ex)) {
        setSets('1');
        setReps('0');
        setDuration('');
        setDistanceKm('');
      } else {
        setSets('3');
        setReps('0');
        setDuration('');
        setDistanceKm('');
        setManualCalories('');
      }
    } else {
      setSets('3');
      setReps('10');
      setWeight('0');
      setDuration('0');
    }
  };

  const handleResetSelection = () => {
    setPickedExercise(null);
    setSelectedExercise('');
    setDistanceKm('');
    setCustomExerciseName('');
    setDuration('');
    setManualCalories('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isCardioMode && needsDistance) {
      if (!selectedExercise && !customExerciseName.trim()) {
        return toast.error('Pilih latihan kardio atau ketik nama latihannya!');
      }
      if (!duration || parseInt(duration, 10) <= 0) {
        return toast.error('Durasi latihan wajib diisi (minimal 1 menit)!');
      }
    } else if (isCardioMode && !needsDistance) {
      if (!selectedExercise) {
        return toast.error('Pilih gerakan latihan terlebih dahulu!');
      }
      const hasSetReps = parseInt(sets, 10) > 0 && parseInt(reps, 10) > 0;
      const hasDuration = parseInt(duration, 10) > 0;
      if (!hasSetReps && !hasDuration) {
        return toast.error('Isi minimal Set & Repetisi atau Durasi latihan!');
      }
    } else if (!selectedExercise) {
      return toast.error('Pilih gerakan latihan terlebih dahulu!');
    }

    setIsSubmitting(true);
    try {
      let payload: Record<string, any>;
      if (isCardioMode && needsDistance) {
        payload = {
          date: selectedDate,
          sets: 1,
          reps: 0,
          weight_kg: 0,
          duration_minutes: parseInt(duration, 10) || 0,
          distance_km: distanceKm ? parseFloat(distanceKm) : null,
          manual_calories: manualCalories ? parseInt(manualCalories, 10) : null,
        };
        if (selectedExercise) {
          payload.exercise = parseInt(selectedExercise, 10);
        } else {
          payload.exercise_name = customExerciseName.trim();
        }
      } else if (isCardioMode && !needsDistance) {
        payload = {
          date: selectedDate,
          exercise: parseInt(selectedExercise, 10),
          sets: parseInt(sets, 10) || 1,
          reps: parseInt(reps, 10) || 0,
          weight_kg: 0,
          duration_minutes: parseInt(duration, 10) || 0,
          distance_km: null,
          manual_calories: null,
        };
      } else {
        payload = {
          date: selectedDate,
          exercise: parseInt(selectedExercise, 10),
          sets: parseInt(sets, 10) || 1,
          reps: parseInt(reps, 10) || 0,
          weight_kg: parseFloat(weight) || 0,
          duration_minutes: 0,
        };
      }

      const res = await api.post('tracker/workout-logs/', payload);
      setLogs([res.data, ...logs]);
      if (pickedExercise) {
        fetchExerciseHistory(pickedExercise);
      }
      toast.success('Latihan berhasil dicatat!');

      if (isCardioMode && needsDistance) {
        setCustomExerciseName('');
        setDuration('');
        setDistanceKm('');
        setManualCalories('');
      } else if (isCardioMode) {
        setSets('3');
        setReps('0');
        setDuration('');
      } else {
        setSets('3');
        setReps('10');
      }
    } catch (err) {
      console.error('Gagal mencatat', err);
      toast.error('Gagal mencatat latihan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Hapus catatan latihan ini?')) return;
    try {
      await api.delete(`tracker/workout-logs/${id}/`);
      setLogs(logs.filter((log) => log.id !== id));
      toast.success('Catatan dihapus');
    } catch (err) {
      console.error('Gagal hapus', err);
      toast.error('Gagal menghapus catatan');
    }
  };

  if (isLoading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm text-center max-w-sm w-full">
          <p className="text-slate-600 mb-6">{error}</p>
          <button
            type="button"
            onClick={fetchData}
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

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
              aria-current="page"
              aria-label="Latihan"
              title="Latihan"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-slate-100 text-indigo-600 transition-colors"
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
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <LayoutGrid className="w-5 h-5 text-indigo-600" />
                <span>Dashboard</span>
              </Link>

              <Link
                href="/workout"
                aria-current="page"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold bg-indigo-50 text-indigo-600 transition-colors"
              >
                <Dumbbell className="w-5 h-5" />
                <span>Latihan</span>
              </Link>

              <Link
                href="/progress"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                <span>Progress</span>
              </Link>

              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <UserPen className="w-5 h-5 text-indigo-600" />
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

      {/* Main Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* Page Header */}
        <section
          aria-label="Header Jurnal Fitness"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
        >
          <div className="flex items-center justify-between sm:justify-start gap-2.5">
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Jurnal Fitness
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-[11px] sm:text-xs font-semibold shadow-2xs whitespace-nowrap">
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-80h80v80h320v-80h80v80h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Z" />
              </svg>
              <span className="sm:hidden">{formattedTodayMobile}</span>
              <span className="hidden sm:inline">{formattedToday}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl sm:rounded-full bg-white sm:bg-slate-100 border border-slate-200 text-indigo-600 text-xs sm:text-sm font-semibold tabular-nums">
            <span>{todayStats.count} Latihan Hari Ini</span>
            {todayStats.totalVolume > 0 && (
              <span>• Vol {todayStats.totalVolume.toLocaleString('id-ID')} kg</span>
            )}
            {todayStats.totalCardioCalories > 0 && (
              <span>• {todayStats.totalCardioCalories.toLocaleString('id-ID')} kkal Terbakar</span>
            )}
          </div>
        </section>

        {/* Balanced 2-Column Desktop Grid (7/12 Left + 5/12 Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
          {/* Left Column (7/12): Catat Latihan (Otomatis Beban / Kardio) */}
          <article className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-4">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 text-indigo-600 shrink-0">
                  {isCardioMode ? (
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                      <path d="m216-160-56-56 384-384H440v80h-80v-160h233q16 0 31 6t26 17l120 119q27 27 66 42t84 16v80q-62 0-112.5-19T718-476l-40-42-88 88 90 90v260h-80v-220l-93-94-291 234Zm484-560q-33 0-56.5-23.5T620-800q0-33 23.5-56.5T700-880q33 0 56.5 23.5T780-800q0 33-23.5 56.5T700-720Z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                      <path d="m826-585-56-56 30-31-128-128-31 30-57-57 30-31q23-23 57-22.5t57 23.5l129 129q23 23 23 56.5T857-615l-31 30ZM346-104q-23 23-56.5 23T233-104L104-233q-23-23-23-56.5t23-56.5l30-30 57 57-31 30 129 129 30-31 57 57-30 31Zm397-336 57-57-303-303-57 57 303 303ZM463-160l57-58-302-302-58 57 303 303Zm-6-234 110-109-64-64-109 110 63 63Zm63 290q-23 23-57 23t-57-23L104-406q-23-23-23-57t23-57l57-57q23-23 56.5-23t56.5 23l63 63 110-110-63-62q-23-23-23-57t23-57l57-57q23-23 57-23t57 23l302 303q23 23 23 57t-23 57l-57 57q-23 23-56.5 23T644-383l-63-63-110 109 63 64q23 23 23 56.5T534-160l-57 56Z" />
                    </svg>
                  )}
                </span>
                <h2 className="text-base sm:text-xl font-bold text-slate-900 truncate">
                  {isCardioMode ? 'Catat Latihan Kardio' : 'Catat Latihan'}
                </h2>
              </div>

              {/* Import File .GPX hanya muncul di Mode Kardio */}
              {isCardioMode && (
                <div className="shrink-0">
                  <input
                    type="file"
                    accept=".gpx"
                    ref={gpxInputRef}
                    onChange={handleGpxUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => gpxInputRef.current?.click()}
                    disabled={isParsingGpx}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-indigo-600 hover:bg-indigo-50 active:bg-indigo-100 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-60"
                  >
                    <svg className="w-4 h-4" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                      <path d="M440-320v-326L336-542l-56-58 200-200 200 200-56 58-104-104v326h-80ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z" />
                    </svg>
                    <span>
                      {isParsingGpx ? 'Membaca...' : (
                        <>
                          <span className="sm:hidden">Import .GPX</span>
                          <span className="hidden sm:inline">Import File .GPX</span>
                        </>
                      )}
                    </span>
                  </button>
                </div>
              )}
            </header>

            {/* Horizontal Scrollable Category Filter Pills (Edge-to-edge di mobile) */}
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
              role="tablist"
              aria-label="Filter kategori latihan"
            >
              {CATEGORIES.map((cat) => {
                const isActive = exerciseCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setExerciseCategory(cat.value);
                      if (
                        cat.value !== 'all' &&
                        pickedExercise &&
                        pickedExercise.category !== cat.value
                      ) {
                        setPickedExercise(null);
                        setSelectedExercise('');
                        setDistanceKm('');
                      }
                      if (cat.value !== 'cardio' && cat.value !== 'all') {
                        setCustomExerciseName('');
                      }
                    }}
                    className={`px-3.5 py-2 sm:px-3 sm:py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900 active:bg-slate-200 hover:bg-slate-200/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Search Input (text-base di mobile mencegah auto-zoom Safari iOS) */}
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                  <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
                </svg>
              </span>
              <input
                type="search"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder={
                  isCardioMode
                    ? 'Cari latihan kardio (Jogging, Sepeda)...'
                    : 'Cari gerakan...'
                }
                aria-label="Cari gerakan latihan"
                className="w-full rounded-xl border border-slate-200 bg-slate-100 pl-11 pr-4 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none transition-colors"
              />
            </div>

            {/* Scrollable List of Selectable Exercise Items */}
            <ul
              className="flex flex-col gap-2 max-h-56 sm:max-h-60 overflow-y-auto pr-0.5 sm:pr-1"
              role="listbox"
              aria-label="Pilih gerakan latihan"
            >
              {isSearchingEx ? (
                <li className="p-4 text-center text-sm text-slate-400">Mencari gerakan...</li>
              ) : exerciseResults.length === 0 ? (
                <li className="p-4 text-center text-xs sm:text-sm text-slate-400 rounded-xl border border-dashed border-slate-200">
                  {isCardioMode
                    ? 'Tidak ada di daftar. Ketik nama latihan kardio di bawah untuk mencatat manual.'
                    : 'Tidak ada gerakan ditemukan'}
                </li>
              ) : (
                <>
                  {exerciseResults.map((ex) => {
                    const isSelected = String(ex.id) === selectedExercise;
                    const isExCardio = ex.category === 'cardio';
                    const subBadge = isExCardio
                      ? isDistanceBasedCardio(ex)
                        ? 'Durasi + Jarak'
                        : 'Set / Rep / Durasi'
                      : formatCategoryLabel(ex.category);

                    return (
                      <li
                        key={ex.id}
                        role="option"
                        aria-selected={isSelected}
                        tabIndex={0}
                        onClick={() => handleSelectExercise(ex)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectExercise(ex);
                          }
                        }}
                        className={`flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 cursor-pointer active:scale-[0.995] transition-all ${
                          isSelected
                            ? 'border-2 border-indigo-600 bg-slate-100'
                            : 'border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                          <span className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                            {ex.name}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold ${
                              isSelected
                                ? 'bg-white text-indigo-600'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {subBadge}
                          </span>
                        </div>

                        {isSelected && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] sm:text-xs font-semibold shrink-0">
                            Dipilih
                          </span>
                        )}
                      </li>
                    );
                  })}
                  {exerciseResults.length >= 50 && (
                    <li className="px-3 py-2 text-xs text-slate-400 bg-slate-50 rounded-xl text-center">
                      Menampilkan 50 gerakan teratas. Ketik nama gerakan untuk hasil lebih spesifik.
                    </li>
                  )}
                </>
              )}
            </ul>

            {/* Selected Exercise Banner */}
            {(pickedExercise || (isCardioMode && customExerciseName)) && (
              <div className="rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-indigo-600 truncate">
                    Dipilih: {pickedExercise ? pickedExercise.name : customExerciseName}
                  </span>
                  <span className="text-[11px] sm:text-xs font-medium text-slate-500">
                    {isCardioMode
                      ? needsDistance
                        ? 'Durasi + Jarak'
                        : 'Set / Rep / Durasi'
                      : formatCategoryLabel(pickedExercise?.category)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetSelection}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-rose-600 active:bg-rose-50 shrink-0 transition-colors"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Dynamic Form Grid + Submit CTA */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-4 pt-3 border-t border-slate-200">
              {isCardioMode && needsDistance ? (
                /* MODE 1: Kardio Berbasis Jarak (Jogging, Sepeda, Import GPX) */
                <div className="flex flex-col gap-3 sm:gap-4">
                  {!pickedExercise && (
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-slate-600">
                        Nama Latihan Kardio <span className="text-rose-600">*</span>
                      </span>
                      <input
                        type="text"
                        value={customExerciseName}
                        onChange={(e) => setCustomExerciseName(e.target.value)}
                        placeholder="Contoh: Jogging Pagi, Bersepeda, Jalan Cepat"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                      />
                    </label>
                  )}

                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    <label className="flex flex-col gap-1 sm:gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                        Durasi (mnt) <span className="text-rose-600">*</span>
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max="600"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="35"
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                      />
                    </label>

                    <label className="flex flex-col gap-1 sm:gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                        Jarak (km) <span className="hidden sm:inline font-normal text-slate-400">(opsional)</span>
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        max="300"
                        value={distanceKm}
                        onChange={(e) => setDistanceKm(e.target.value)}
                        placeholder="5.2"
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                      />
                    </label>

                    <label className="flex flex-col gap-1 sm:gap-1.5">
                      <span className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                        Kalori <span className="hidden sm:inline font-normal text-slate-400">(opsional)</span>
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="5000"
                        value={manualCalories}
                        onChange={(e) => setManualCalories(e.target.value)}
                        placeholder="Auto"
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                      />
                    </label>
                  </div>
                </div>
              ) : isCardioMode ? (
                /* MODE 2: Kardio Non-Jarak / HIIT (Skipping, Switch Kicks, Battle Rope) */
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <label className="flex flex-col gap-1 sm:gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Set</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="30"
                      value={sets}
                      onChange={(e) => setSets(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                    />
                  </label>

                  <label className="flex flex-col gap-1 sm:gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                      Repetisi <span className="hidden sm:inline font-normal text-slate-400">(opsional)</span>
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="500"
                      value={reps}
                      onChange={(e) => setReps(e.target.value)}
                      placeholder="0"
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                    />
                  </label>

                  <label className="flex flex-col gap-1 sm:gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                      Durasi (mnt) <span className="hidden sm:inline font-normal text-slate-400">(opsional)</span>
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="300"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="5"
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                    />
                  </label>
                </div>
              ) : (
                /* MODE 3: Latihan Beban (Strength) */
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <label className="flex flex-col gap-1 sm:gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Set</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="30"
                      value={sets}
                      onChange={(e) => setSets(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                    />
                  </label>

                  <label className="flex flex-col gap-1 sm:gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Repetisi</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="200"
                      value={reps}
                      onChange={(e) => setReps(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                    />
                  </label>

                  <label className="flex flex-col gap-1 sm:gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Beban (kg)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="0"
                      max="500"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 sm:px-3 py-2.5 sm:py-2 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                    />
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 sm:py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 transition-all disabled:opacity-60"
              >
                <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                  <path d="M440-280h80v-160h160v-80H520v-160h-80v160H280v80h160v160Zm40 200q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
                </svg>
                <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Latihan'}</span>
              </button>
            </form>
          </article>

          {/* Right Column (5/12): Panduan Gerakan + Pelacak Progres Latihan */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 sm:gap-5">
            {/* 1. Panduan Gerakan Card */}
            <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-xl font-bold text-slate-900">Panduan Gerakan</h2>
              </header>

              {pickedExercise ? (
                <>
                  {pickedExercise.video_id ? (
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                      <iframe
                        width="100%"
                        height="100%"
                        src={`https://www.youtube.com/embed/${pickedExercise.video_id}`}
                        title={`Tutorial ${pickedExercise.name}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="border-none"
                      />
                    </div>
                  ) : (
                    <div className="py-8 sm:aspect-video w-full rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center p-4 text-center">
                      <p className="text-xs sm:text-sm text-slate-400 font-medium">
                        Video tutorial belum tersedia untuk gerakan ini
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
                    <div className="flex flex-col gap-1 min-w-0">
                      <h3 className="text-sm sm:text-lg font-bold text-slate-900 truncate">
                        {pickedExercise.name}
                      </h3>
                      <span className="inline-flex items-center self-start px-2.5 py-0.5 rounded-full bg-slate-100 text-indigo-600 text-[11px] sm:text-xs font-semibold">
                        {formatCategoryLabel(pickedExercise.category)}
                      </span>
                    </div>

                    <a
                      href={
                        pickedExercise.video_id
                          ? `https://www.youtube.com/watch?v=${pickedExercise.video_id}`
                          : `https://www.youtube.com/results?search_query=${encodeURIComponent(
                              pickedExercise.name + ' tutorial'
                            )}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl bg-rose-50 text-rose-800 hover:bg-rose-100 active:bg-rose-100 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      <svg className="w-4 h-4" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                        <path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h280v80H200v560h560v-280h80v280q0 33-23.5 56.5T760-120H200Zm188-212-56-56 372-372H560v-80h280v280h-80v-144L388-332Z" />
                      </svg>
                      <span>Buka di YouTube</span>
                    </a>
                  </div>
                </>
              ) : (
                <div className="py-7 px-4 sm:aspect-video w-full rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center sm:p-6 text-center">
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Pilih gerakan dari daftar di atas untuk melihat panduan video
                  </p>
                </div>
              )}
            </article>

            {/* 2. Pelacak Progres Latihan Card */}
            <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-xl font-bold text-slate-900">Pelacak Progres Latihan</h2>
                <span className="text-[11px] sm:text-xs font-semibold text-indigo-600 whitespace-nowrap">
                  7 Sesi Terakhir
                </span>
              </header>

              {isLoadingHistory ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs sm:text-sm text-indigo-600">
                  <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <span>Memuat riwayat latihan...</span>
                </div>
              ) : !selectedExercise ? (
                <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center">
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Pilih gerakan untuk melihat perbandingan 7 sesi terakhir Anda.
                  </p>
                </div>
              ) : exerciseHistory.length === 0 ? (
                <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center">
                  <p className="text-xs sm:text-sm text-slate-500 font-medium">
                    Ini adalah pertama kalinya Anda mencatat gerakan ini. Tentukan baseline Anda hari ini!
                  </p>
                </div>
              ) : (
                <>
                  {/* Column headers khusus mode Kardio Berbasis Jarak */}
                  {isCardioMode && needsDistance && (
                    <div className="grid grid-cols-3 gap-2 px-3 sm:px-4 text-slate-400 text-[11px] sm:text-xs font-semibold">
                      <span>Tanggal</span>
                      <span className="text-right">Durasi</span>
                      <span className="text-right">Jarak</span>
                    </div>
                  )}

                  <ul className="flex flex-col gap-2">
                    {exerciseHistory.map((history, index) => {
                      const isLatest = index === 0;
                      const dateStr = new Date(history.date).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                      });

                      if (isCardioMode && needsDistance) {
                        return (
                          <li
                            key={history.id}
                            className={`rounded-xl px-3 sm:px-4 py-2.5 grid grid-cols-3 gap-2 items-center tabular-nums text-xs sm:text-sm ${
                              isLatest
                                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                                : 'border border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <span>{dateStr}</span>
                            <span className="text-right">{history.duration_minutes} mnt</span>
                            <span className="text-right">
                              {Number(history.distance_km) > 0 ? `${history.distance_km} km` : '-'}
                            </span>
                          </li>
                        );
                      }

                      if (isCardioMode) {
                        return (
                          <li
                            key={history.id}
                            className={`rounded-xl px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 tabular-nums text-xs sm:text-sm ${
                              isLatest
                                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                                : 'border border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <span>{dateStr}</span>
                            <span className="text-right">
                              {history.sets} x {history.reps}
                              {Number(history.duration_minutes) > 0
                                ? ` • ${history.duration_minutes} mnt`
                                : ''}
                            </span>
                          </li>
                        );
                      }

                      const vol =
                        Number(history.sets || 0) *
                        Number(history.reps || 0) *
                        (Number(history.weight_kg) || 1);

                      return (
                        <li
                          key={history.id}
                          className={`rounded-xl px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 tabular-nums text-xs sm:text-sm ${
                            isLatest
                              ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                              : 'border border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <span className="shrink-0">{dateStr}</span>
                          <span className="text-right truncate">
                            Vol: {vol.toLocaleString('id-ID')}{' '}
                            {Number(history.weight_kg) > 0 ? 'kg' : 'reps'} • {history.sets}x
                            {history.reps}
                            {Number(history.weight_kg) > 0 ? ` (${history.weight_kg}kg)` : ''}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Soft Indigo Tip Box */}
                  <div className="rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 sm:px-4 sm:py-3">
                    {isCardioMode && needsDistance ? (
                      <p className="text-xs sm:text-sm text-indigo-700 leading-relaxed">
                        💡 Target hari ini: Coba tingkatkan durasi menjadi{' '}
                        <strong>{Number(lastRecord?.duration_minutes ?? 0) + 5} menit</strong>
                        {Number(lastRecord?.distance_km) > 0 && (
                          <>
                            {' '}
                            atau jarak menjadi{' '}
                            <strong>{(Number(lastRecord.distance_km) + 0.5).toFixed(1)} km</strong>
                          </>
                        )}
                      </p>
                    ) : isCardioMode ? (
                      <p className="text-xs sm:text-sm text-indigo-700 leading-relaxed">
                        💡 Target hari ini:{' '}
                        {Number(lastRecord?.reps) > 0 ? (
                          <>
                            coba tambah repetisi menjadi{' '}
                            <strong>{Number(lastRecord.reps) + 2} reps</strong>
                          </>
                        ) : (
                          <>
                            coba tambah menjadi{' '}
                            <strong>{Number(lastRecord?.sets ?? 1) + 1} set</strong>
                          </>
                        )}
                        {Number(lastRecord?.duration_minutes) > 0 && (
                          <>
                            {' '}
                            atau durasi menjadi{' '}
                            <strong>{Number(lastRecord.duration_minutes) + 1} menit</strong>
                          </>
                        )}
                      </p>
                    ) : (
                      <p className="text-xs sm:text-sm text-indigo-700 leading-relaxed">
                        💡 Target hari ini: Coba naikkan beban menjadi{' '}
                        <strong>{(Number(lastRecord?.weight_kg ?? 0) + 2.5).toFixed(1)} kg</strong>{' '}
                        atau tambah repetisi menjadi{' '}
                        <strong>{(lastRecord?.reps ?? 0) + 1} reps</strong>
                      </p>
                    )}
                  </div>
                </>
              )}
            </article>
          </div>
        </div>

        {/* Bottom Full-Width Section: Riwayat Hari Ini */}
        <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3 sm:gap-4">
          <header className="flex items-center justify-between gap-3">
            <h2 className="text-base sm:text-xl font-bold text-slate-900">Riwayat Hari Ini</h2>
            <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold tabular-nums whitespace-nowrap">
              {logs.length} latihan
            </span>
          </header>

          {logs.length === 0 ? (
            <div className="py-8 sm:py-10 px-4 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Belum ada latihan yang dicatat hari ini
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5 sm:gap-3">
              {logs.map((log) => {
                const isCardioLog =
                  log.category === 'cardio' || log.exercise_detail?.category === 'cardio';
                const logName = log.exercise_name || log.exercise_detail?.name || 'Latihan';
                const logCategoryLabel = formatCategoryLabel(
                  log.category || log.exercise_detail?.category
                );
                const logVolume =
                  Number(log.sets || 0) * Number(log.reps || 0) * Number(log.weight_kg || 0);
                const logCalories = Number(log.calories_burned || log.manual_calories || 0);

                return (
                  <li
                    key={log.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 p-3.5 sm:p-4 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 text-indigo-600 shrink-0 mt-0.5 sm:mt-0">
                        {isCardioLog ? (
                          <svg
                            className="w-4 h-4 sm:w-5 sm:h-5"
                            viewBox="0 -960 960 960"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="m216-160-56-56 384-384H440v80h-80v-160h233q16 0 31 6t26 17l120 119q27 27 66 42t84 16v80q-62 0-112.5-19T718-476l-40-42-88 88 90 90v260h-80v-220l-93-94-291 234Zm484-560q-33 0-56.5-23.5T620-800q0-33 23.5-56.5T700-880q33 0 56.5 23.5T780-800q0 33-23.5 56.5T700-720Z" />
                          </svg>
                        ) : (
                          <svg
                            className="w-4 h-4 sm:w-5 sm:h-5"
                            viewBox="0 -960 960 960"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="m826-585-56-56 30-31-128-128-31 30-57-57 30-31q23-23 57-22.5t57 23.5l129 129q23 23 23 56.5T857-615l-31 30ZM346-104q-23 23-56.5 23T233-104L104-233q-23-23-23-56.5t23-56.5l30-30 57 57-31 30 129 129 30-31 57 57-30 31Zm397-336 57-57-303-303-57 57 303 303ZM463-160l57-58-302-302-58 57 303 303Zm-6-234 110-109-64-64-109 110 63 63Zm63 290q-23 23-57 23t-57-23L104-406q-23-23-23-57t23-57l57-57q23-23 56.5-23t56.5 23l63 63 110-110-63-62q-23-23-23-57t23-57l57-57q23-23 57-23t57 23l302 303q23 23 23 57t-23 57l-57 57q-23 23-56.5 23T644-383l-63-63-110 109 63 64q23 23 23 56.5T534-160l-57 56Z" />
                          </svg>
                        )}
                      </span>

                      <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                        <span className="text-sm sm:text-base font-semibold text-slate-900 line-clamp-2 sm:truncate">
                          {logName}
                        </span>

                        {isCardioLog ? (
                          <span className="text-xs sm:text-sm text-slate-500 tabular-nums">
                            {log.has_distance || Number(log.distance_km) > 0 ? (
                              <>
                                Kardio • {log.duration_minutes} Menit
                                {Number(log.distance_km) > 0 ? ` • ${log.distance_km} km` : ''}
                                {logCalories > 0 ? ` • ${logCalories} kkal` : ''}
                              </>
                            ) : (
                              <>
                                Kardio • {log.sets} Set
                                {Number(log.reps) > 0 ? ` x ${log.reps} Reps` : ''}
                                {Number(log.duration_minutes) > 0
                                  ? ` • ${log.duration_minutes} Menit`
                                  : ''}
                              </>
                            )}
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-slate-100 text-indigo-600 text-[11px] sm:text-xs font-semibold">
                              {logCategoryLabel}
                            </span>
                            <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                              {log.sets} Set x {log.reps} Reps
                            </span>
                            {Number(log.weight_kg) > 0 && (
                              <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                                {log.weight_kg} kg
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                      <div className="flex items-center gap-2">
                        {isCardioLog && logCalories > 0 && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold tabular-nums">
                            {logCalories} kkal
                          </span>
                        )}

                        {!isCardioLog && logVolume > 0 && (
                          <span className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                            Vol: {logVolume.toLocaleString('id-ID')} kg
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(log.id)}
                        aria-label={`Hapus ${logName}`}
                        className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-xl text-rose-600 hover:bg-rose-50 active:bg-rose-100 transition-colors ml-auto sm:ml-0"
                      >
                        <svg
                          className="w-5 h-5"
                          viewBox="0 -960 960 960"
                          fill="currentColor"
                          aria-hidden="true"
                        >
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
    </div>
  );
}