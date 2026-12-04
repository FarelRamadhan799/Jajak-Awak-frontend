'use client';
import { useEffect, useState, useMemo } from 'react';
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

interface ActivityOption {
  value: number;
  code: string;
  label: string;
  desc: string;
  icon: 'chair' | 'walk' | 'run' | 'dumbbell';
}

interface GoalOption {
  id: string;
  code: string;
  label: string;
  offset: number;
  badgeText: string;
  badgeTone: 'rose' | 'indigo' | 'slate' | 'emerald';
  fullWidth?: boolean;
}

const ACTIVITY_OPTIONS: ActivityOption[] = [
  {
    value: 1.2,
    code: 'sedentary',
    label: 'Jarang Beraktivitas',
    desc: 'Kerja duduk',
    icon: 'chair',
  },
  {
    value: 1.375,
    code: 'light',
    label: 'Aktivitas Ringan',
    desc: '1-3x/minggu',
    icon: 'walk',
  },
  {
    value: 1.55,
    code: 'moderate',
    label: 'Aktivitas Sedang',
    desc: '3-5x/minggu',
    icon: 'run',
  },
  {
    value: 1.725,
    code: 'active',
    label: 'Aktivitas Berat',
    desc: '6-7x/minggu',
    icon: 'dumbbell',
  },
];

const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'fat_loss',
    code: 'fat_loss',
    label: 'Penurunan Lemak',
    offset: -500,
    badgeText: '-500 kkal',
    badgeTone: 'rose',
  },
  {
    id: 'light_cut',
    code: 'slow_cut',
    label: 'Cutting Ringan',
    offset: -250,
    badgeText: '-250 kkal',
    badgeTone: 'rose',
  },
  {
    id: 'recomp',
    code: 'recomp',
    label: 'Body Recomposition',
    offset: 0,
    badgeText: '0 kkal',
    badgeTone: 'indigo',
  },
  {
    id: 'maintain',
    code: 'maintenance',
    label: 'Mempertahankan Berat',
    offset: 0,
    badgeText: '0 kkal',
    badgeTone: 'slate',
  },
  {
    id: 'lean_bulk',
    code: 'lean_bulk',
    label: 'Lean Bulk',
    offset: 200,
    badgeText: '+200 kkal',
    badgeTone: 'emerald',
  },
  {
    id: 'muscle_gain',
    code: 'muscle_gain',
    label: 'Meningkatkan Massa Otot',
    offset: 300,
    badgeText: '+300 kkal',
    badgeTone: 'emerald',
  },
  {
    id: 'weight_gain',
    code: 'weight_gain',
    label: 'Menambah Berat Badan',
    offset: 500,
    badgeText: '+500 kkal',
    badgeTone: 'emerald',
    fullWidth: true,
  },
];

export default function ProfilePage() {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'Pria' | 'Wanita'>('Pria');
  const [height, setHeight] = useState<string>('175');
  const [weight, setWeight] = useState<string>('72');
  const [dob, setDob] = useState<string>('2000-05-14');
  const [activityMultiplier, setActivityMultiplier] = useState<number>(1.55);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('recomp');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showAdminButton, setShowAdminButton] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setShowAdminButton(isAdmin());
  }, []);

  // Muat profil awal dari backend
  useEffect(() => {
    const token = localStorage.getItem('access');
    if (!token) {
      window.location.replace('/login');
      return;
    }

    const loadProfile = async () => {
      try {
        let profileData: any = null;

        try {
          const res = await api.get('users/profile/');
          profileData = res.data;
        } catch {
          try {
            const res = await api.get('tracker/profile/');
            profileData = res.data;
          } catch {
            const sumRes = await api.get('tracker/summary/');
            if (sumRes.data?.user_name) {
              setName(sumRes.data.user_name);
            }
          }
        }

        if (profileData) {
          if (profileData.name || profileData.full_name || profileData.username) {
            setName(profileData.name || profileData.full_name || profileData.username);
          }
          if (profileData.gender) {
            const g = String(profileData.gender).toLowerCase();
            setGender(g === 'f' || g === 'female' || g === 'wanita' ? 'Wanita' : 'Pria');
          }
          if (profileData.height || profileData.height_cm) {
            setHeight(String(profileData.height || profileData.height_cm));
          }
          if (profileData.weight || profileData.weight_kg) {
            setWeight(String(profileData.weight || profileData.weight_kg));
          }
          if (profileData.date_of_birth || profileData.dob || profileData.birth_date) {
            setDob(profileData.date_of_birth || profileData.dob || profileData.birth_date);
          }
          if (profileData.activity_level || profileData.activity_multiplier) {
            const act = profileData.activity_level ?? profileData.activity_multiplier;
            const numAct = parseFloat(act);
            if (!Number.isNaN(numAct)) {
              setActivityMultiplier(numAct);
            } else {
              const found = ACTIVITY_OPTIONS.find((a) => a.code === String(act).toLowerCase());
              if (found) setActivityMultiplier(found.value);
            }
          }
          if (profileData.goal || profileData.fitness_goal) {
            const gVal = String(profileData.goal || profileData.fitness_goal).toLowerCase();
            const matchedGoal = GOAL_OPTIONS.find(
              (g) => g.id === gVal || g.code === gVal || g.label.toLowerCase() === gVal
            );
            if (matchedGoal) setSelectedGoalId(matchedGoal.id);
          }
        }
      } catch (err) {
        console.error('Gagal memuat profil:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const selectedGoal = useMemo(
    () => GOAL_OPTIONS.find((g) => g.id === selectedGoalId) || GOAL_OPTIONS[2],
    [selectedGoalId]
  );

  // Kalkulasi real-time: Umur, BMI, BMR, TDEE, dan Target Kalori
  const metrics = useMemo(() => {
    const h = Math.max(100, Math.min(250, parseFloat(height) || 175));
    const w = Math.max(25, Math.min(300, parseFloat(weight) || 72));

    const birth = new Date(dob || '2000-05-14');
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
    age = Math.max(13, Math.min(100, Number.isNaN(age) ? 26 : age));

    const bmi = w / Math.pow(h / 100, 2);

    let bmiStatus = 'Normal';
    let bmiPointerPct = 38;
    let bmiBadgeClass = 'bg-emerald-50 text-emerald-800';

    if (bmi < 18.5) {
      bmiStatus = 'Kurus';
      bmiPointerPct = 12;
      bmiBadgeClass = 'bg-sky-50 text-sky-800';
    } else if (bmi < 25) {
      bmiStatus = 'Normal';
      bmiPointerPct = 38;
      bmiBadgeClass = 'bg-emerald-50 text-emerald-800';
    } else if (bmi < 30) {
      bmiStatus = 'Berlebih';
      bmiPointerPct = 62;
      bmiBadgeClass = 'bg-amber-100 text-amber-800';
    } else {
      bmiStatus = 'Obesitas';
      bmiPointerPct = 88;
      bmiBadgeClass = 'bg-rose-50 text-rose-800';
    }

    const bmrBase = 10 * w + 6.25 * h - 5 * age + (gender === 'Pria' ? 5 : -161);
    const bmr = Math.round(bmrBase);
    const tdee = Math.round(bmrBase * activityMultiplier);
    const targetCalories = Math.max(1200, tdee + selectedGoal.offset);

    let recommendationText = '';
    if (bmi < 18.5) {
      recommendationText =
        selectedGoal.offset < 0
          ? `Skor BMI Anda (${bmi.toFixed(1)}) berada di kategori Kurus. Sebaiknya pilih target surplus kalori ringan seperti Lean Bulk atau Menambah Berat Badan untuk mendukung kesehatan tubuh.`
          : `Skor BMI Anda (${bmi.toFixed(1)}) berada di kategori Kurus. Target ${selectedGoal.label} membantu memenuhi kebutuhan energi dan mendukung peningkatan berat badan secara bertahap.`;
    } else if (bmi < 25) {
      recommendationText = `Skor BMI Anda (${bmi.toFixed(1)}) berada di kategori Normal. Target ${selectedGoal.label} aman untuk menjaga kebugaran dan komposisi tubuh Anda secara seimbang.`;
    } else if (bmi < 30) {
      recommendationText =
        selectedGoal.offset > 200
          ? `Skor BMI Anda (${bmi.toFixed(1)}) berada di kategori Berlebih. Pertimbangkan Cutting Ringan atau Body Recomposition agar progres tetap nyaman dan terukur.`
          : `Skor BMI Anda (${bmi.toFixed(1)}) berada di kategori Berlebih. Target ${selectedGoal.label} membantu mengatur asupan energi harian secara bertahap.`;
    } else {
      recommendationText = `Skor BMI Anda (${bmi.toFixed(1)}) berada di kategori Obesitas. Target ${selectedGoal.label} dengan defisit kalori terukur dan aktivitas rutin sangat disarankan.`;
    }

    return {
      age,
      bmi,
      bmiStatus,
      bmiPointerPct,
      bmiBadgeClass,
      bmr,
      tdee,
      targetCalories,
      recommendationText,
    };
  }, [height, weight, dob, gender, activityMultiplier, selectedGoal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const activeOption =
      ACTIVITY_OPTIONS.find((opt) => opt.value === activityMultiplier) || ACTIVITY_OPTIONS[2];

    const payload = {
      name: name.trim() || 'Manusia Sehat',
      gender: gender === 'Pria' ? 'M' : 'F',
      height: parseFloat(height),
      weight: parseFloat(weight),
      date_of_birth: dob,
      activity_level: activeOption.code,
      activity_multiplier: activityMultiplier,
      goal: selectedGoal.code,
      calorie_offset: selectedGoal.offset,
      target_calories: metrics.targetCalories,
    };

    try {
      try {
        await api.patch('users/profile/', payload);
      } catch {
        await api.put('tracker/profile/', payload);
      }
      toast.success('Profil berhasil disimpan & target kalori dihitung!');
    } catch (err: any) {
      console.error('Gagal menyimpan profil:', err.response?.data || err.message);
      toast.error('Gagal menyimpan perubahan profil. Periksa koneksi atau data Anda.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderActivityIcon = (icon: ActivityOption['icon']) => {
    switch (icon) {
      case 'chair':
        return (
          <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
            <path d="M200-120v-80h240v-160H240q-33 0-56.5-23.5T160-440v-200q0-33 23.5-56.5T240-720h40v-80q0-33 23.5-56.5T360-880h240q33 0 56.5 23.5T680-800v80h40q33 0 56.5 23.5T800-640v200q0 33-23.5 56.5T720-360H520v160h240v80H200Zm160-600h240v-80H360v80ZM240-440h480v-200H240v200Zm0 0v-200 200Z" />
          </svg>
        );
      case 'walk':
        return (
          <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
            <path d="m280-40 112-564-72 28v136h-80v-188l202-86q14-6 29.5-7t29.5 4q14 5 26.5 14t20.5 23l40 64q26 42 70.5 69T760-520v80q-70 0-125-29t-94-74l-25 123 84 80v300h-80v-260l-84-64-72 324h-84Zm260-700q-33 0-56.5-23.5T460-820q0-33 23.5-56.5T540-900q33 0 56.5 23.5T620-820q0 33-23.5 56.5T540-740Z" />
          </svg>
        );
      case 'run':
        return (
          <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
            <path d="m216-160-56-56 384-384H440v80h-80v-160h233q16 0 31 6t26 17l120 119q27 27 66 42t84 16v80q-62 0-112.5-19T718-476l-40-42-88 88 90 90v260h-80v-220l-93-94-291 234Zm484-560q-33 0-56.5-23.5T620-800q0-33 23.5-56.5T700-880q33 0 56.5 23.5T780-800q0 33-23.5 56.5T700-720Z" />
          </svg>
        );
      case 'dumbbell':
        return (
          <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
            <path d="m826-585-56-56 30-31-128-128-31 30-57-57 30-31q23-23 57-22.5t57 23.5l129 129q23 23 23 56.5T857-615l-31 30ZM346-104q-23 23-56.5 23T233-104L104-233q-23-23-23-56.5t23-56.5l30-30 57 57-31 30 129 129 30-31 57 57-30 31Zm397-336 57-57-303-303-57 57 303 303ZM463-160l57-58-302-302-58 57 303 303Zm-6-234 110-109-64-64-109 110 63 63Zm63 290q-23 23-57 23t-57-23L104-406q-23-23-23-57t23-57l57-57q23-23 56.5-23t56.5 23l63 63 110-110-63-62q-23-23-23-57t23-57l57-57q23-23 57-23t57 23l302 303q23 23 23 57t-23 57l-57 57q-23 23-56.5 23T644-383l-63-63-110 109 63 64q23 23 23 56.5T534-160l-57 56Z" />
          </svg>
        );
    }
  };

  if (isLoading) return <DashboardSkeleton />;

  return (
    /* Menggunakan overflow-x-clip agar lg:sticky tetap berfungsi terhadap viewport */
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased overflow-x-clip pb-10 sm:pb-12">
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
              aria-current="page"
              aria-label="Profile"
              title="Profile"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-slate-100 text-indigo-600 transition-colors"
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
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <Dumbbell className="w-5 h-5 text-indigo-600" />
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
                aria-current="page"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold bg-indigo-50 text-indigo-600 transition-colors"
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

      {/* Main Centered Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 flex flex-col gap-3.5 sm:gap-5">
        {/* Page Header */}
        <section
          aria-label="Judul Halaman Profile"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
        >
          <div className="flex items-start sm:items-center justify-between gap-2">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                Personalisasi Profile
              </h1>
              <p className="text-xs sm:text-base text-slate-600">
                Data ini digunakan untuk menghitung kebutuhan nutrisi dan target kalori harian Anda
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              aria-label="Panduan perhitungan"
              className="sm:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 active:bg-slate-100 shadow-2xs text-xs font-semibold shrink-0 transition-colors"
            >
              <svg className="w-4 h-4 text-indigo-600" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="M440-280h80v-240h-80v240Zm40-320q17 0 28.5-11.5T520-640q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640q0 17 11.5 28.5T480-600Zm0 520q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
              </svg>
              <span>Panduan</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-sm text-sm font-semibold shrink-0 transition-colors"
          >
            <svg className="w-5 h-5 text-indigo-600" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
              <path d="M440-280h80v-240h-80v240Zm40-320q17 0 28.5-11.5T520-640q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640q0 17 11.5 28.5T480-600Zm0 520q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
            </svg>
            <span>Panduan</span>
          </button>
        </section>

        {/* Balanced 2-Column Desktop Grid (7/12 Left + 5/12 Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
          {/* Left Column (7/12): Main Profile Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-7 shadow-sm flex flex-col gap-4 sm:gap-5"
          >
            {/* 1. Informasi Personal */}
            <section className="flex flex-col gap-3.5 sm:gap-4">
              <h2 className="text-base sm:text-xl font-bold text-slate-900">Informasi Personal</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 items-end">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-slate-600">Nama</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nama Anda"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-3 sm:py-2.5 text-base text-slate-900 focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-slate-600">Gender</span>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pilih gender">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={gender === 'Pria'}
                      onClick={() => setGender('Pria')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-3 sm:py-2.5 rounded-xl text-sm font-semibold active:scale-[0.99] transition-all ${
                        gender === 'Pria'
                          ? 'border-2 border-indigo-600 bg-slate-100 text-indigo-600'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 active:bg-slate-50'
                      }`}
                    >
                      <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                        <path d="M800-800v240h-80v-103L561-505q19 28 29 59.5t10 65.5q0 92-64 156t-156 64q-92 0-156-64t-64-156q0-92 64-156t156-64q33 0 65 9.5t59 29.5l159-159H560v-80h240ZM380-520q-58 0-99 41t-41 99q0 58 41 99t99 41q58 0 99-41t41-99q0-58-41-99t-99-41Z" />
                      </svg>
                      <span>Pria</span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={gender === 'Wanita'}
                      onClick={() => setGender('Wanita')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-3 sm:py-2.5 rounded-xl text-sm font-semibold active:scale-[0.99] transition-all ${
                        gender === 'Wanita'
                          ? 'border-2 border-indigo-600 bg-slate-100 text-indigo-600'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 active:bg-slate-50'
                      }`}
                    >
                      <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                        <path d="M440-120v-80h80v-80h80v-84q-79-14-129.5-75.5T260-582q0-91 64.5-154.5T480-800q91 0 155.5 63.5T700-582q0 81-50.5 142.5T520-364v84h80v80h-80v80h-80Zm40-320q58 0 99-41t41-99q0-58-41-99t-99-41q-58 0-99 41t-41 99q0 58 41 99t99 41Z" />
                      </svg>
                      <span>Wanita</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* 2. Metrik Fisik */}
            <section className="flex flex-col gap-3.5 sm:gap-4">
              <h2 className="text-base sm:text-xl font-bold text-slate-900">Metrik Fisik</h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600">
                    Tinggi Badan (cm)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="100"
                    max="240"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-3 sm:py-2.5 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600">
                    Berat Badan (kg)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="30"
                    max="250"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-3 sm:py-2.5 text-base font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600">
                    Tanggal Lahir
                  </span>
                  <input
                    type="date"
                    value={dob}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setDob(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-3 sm:py-2.5 text-base sm:text-sm text-slate-900 focus:border-indigo-600 focus:bg-white outline-none transition-colors"
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600">Umur</span>
                  <div className="flex items-center justify-center h-full min-h-[48px] sm:min-h-[44px] rounded-xl sm:rounded-full bg-slate-100 border border-slate-200 px-3">
                    <span className="text-sm font-semibold text-indigo-600 tabular-nums whitespace-nowrap">
                      {metrics.age} Tahun
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* 3. Intensitas Aktivitas */}
            <section className="flex flex-col gap-3.5 sm:gap-4">
              <h2 className="text-base sm:text-xl font-bold text-slate-900">Intensitas Aktivitas</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {ACTIVITY_OPTIONS.map((option) => {
                  const isActive = Math.abs(activityMultiplier - option.value) < 0.01;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      onClick={() => setActivityMultiplier(option.value)}
                      className={`flex items-center sm:items-start justify-between gap-3 text-left rounded-2xl p-3.5 sm:p-4 active:scale-[0.995] transition-all ${
                        isActive
                          ? 'border-2 border-indigo-600 bg-slate-100'
                          : 'border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center sm:items-start gap-3 min-w-0">
                        <span
                          className={`flex items-center justify-center w-9 h-9 rounded-xl shrink-0 ${
                            isActive
                              ? 'bg-white text-indigo-600 shadow-sm'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {renderActivityIcon(option.icon)}
                        </span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                            {option.label}
                          </span>
                          <span className="text-xs sm:text-sm text-slate-500">{option.desc}</span>
                        </div>
                      </div>

                      {isActive && (
                        <svg
                          className="w-5 h-5 text-indigo-600 shrink-0"
                          viewBox="0 -960 960 960"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="m424-296 282-282-56-56-226 226-114-114-56 56 170 170Zm56 216q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            <hr className="border-slate-200" />

            {/* 4. Target Kebugaran */}
            <section className="flex flex-col gap-3.5 sm:gap-4">
              <h2 className="text-base sm:text-xl font-bold text-slate-900">Target Kebugaran</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                {GOAL_OPTIONS.map((goal) => {
                  const isActive = selectedGoalId === goal.id;

                  let badgeClasses = 'bg-slate-100 text-slate-700';
                  if (isActive) {
                    badgeClasses = 'bg-white text-indigo-600';
                  } else if (goal.badgeTone === 'rose') {
                    badgeClasses = 'bg-rose-50 text-rose-800';
                  } else if (goal.badgeTone === 'emerald') {
                    badgeClasses = 'bg-emerald-50 text-emerald-800';
                  }

                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setSelectedGoalId(goal.id)}
                      className={`${
                        goal.fullWidth ? 'sm:col-span-2' : ''
                      } flex items-center justify-between gap-2 text-left rounded-2xl px-3.5 py-3 sm:px-4 sm:py-3 active:scale-[0.995] transition-all ${
                        isActive
                          ? 'border-2 border-indigo-600 bg-slate-100'
                          : 'border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-row sm:flex-col items-center sm:items-start justify-between sm:justify-start flex-1 gap-2 sm:gap-1 min-w-0">
                        <span
                          className={`text-sm sm:text-base font-semibold truncate ${
                            isActive ? 'text-indigo-600' : 'text-slate-900'
                          }`}
                        >
                          {goal.label}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${badgeClasses}`}
                        >
                          {goal.badgeText}
                        </span>
                      </div>

                      {isActive && (
                        <svg
                          className="w-5 h-5 text-indigo-600 shrink-0"
                          viewBox="0 -960 960 960"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="m424-296 282-282-56-56-226 226-114-114-56 56 170 170Zm56 216q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Soft Amber Contextual Health Alert Box */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 sm:px-4 flex items-start gap-2.5 sm:gap-3 text-amber-900">
                <svg
                  className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
                  viewBox="0 -960 960 960"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="m40-120 440-760 440 760H40Zm138-80h604L480-720 178-200Zm302-40q17 0 28.5-11.5T520-280q0-17-11.5-28.5T480-320q-17 0-28.5 11.5T440-280q0 17 11.5 28.5T480-240Zm-40-120h80v-200h-80v200Zm40-100Z" />
                </svg>
                <p className="text-xs sm:text-sm leading-relaxed">
                  <strong>Kesesuaian BMI:</strong> {metrics.recommendationText}
                </p>
              </div>

              {/* Full-Width Gradient CTA Button */}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 transition-all disabled:opacity-60"
              >
                <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                  <path d="M320-240h60v-80h80v-60h-80v-80h-60v80h-80v60h80v80Zm200-30h200v-60H520v60Zm0-100h200v-60H520v60Zm44-152 56-56 56 56 42-42-56-58 56-56-42-42-56 56-56-56-42 42 56 56-56 58 42 42Zm-314-70h200v-60H250v60Zm-50 472q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Zm0-560v560-560Z" />
                </svg>
                <span>{isSaving ? 'Menyimpan...' : 'Simpan & Hitung Target Kalori'}</span>
              </button>
            </section>
          </form>

          {/* Right Column (5/12): Sticky Summary Cards */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 lg:self-start flex flex-col gap-4 sm:gap-5">
            {/* 1. Indeks Massa Tubuh (BMI) Card */}
            <article className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-xl font-bold text-slate-900">
                  Indeks Massa Tubuh (BMI)
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${metrics.bmiBadgeClass}`}
                >
                  {metrics.bmiStatus}
                </span>
              </header>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
                  {metrics.bmi.toFixed(1)}
                </span>
                <span className="text-xs sm:text-sm text-slate-500">kg/m²</span>
              </div>

              {/* Horizontal 4-Segment Color-Coded BMI Scale Bar */}
              <div className="flex flex-col gap-2">
                <div className="relative pt-3">
                  {/* Active Pointer */}
                  <div
                    className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300"
                    style={{ left: `${metrics.bmiPointerPct}%` }}
                  >
                    <span className="w-2.5 h-2.5 rotate-45 bg-slate-900 block" />
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-3 rounded-full overflow-hidden">
                    <div className="bg-sky-600" title="Kurus (< 18.5)" />
                    <div className="bg-emerald-600" title="Normal (18.5 - 24.9)" />
                    <div className="bg-amber-600" title="Berlebih (25.0 - 29.9)" />
                    <div className="bg-rose-600" title="Obesitas (>= 30.0)" />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1 text-center text-[11px] font-medium text-slate-500">
                  <span className={metrics.bmiStatus === 'Kurus' ? 'text-sky-800 font-bold' : ''}>
                    Kurus
                  </span>
                  <span className={metrics.bmiStatus === 'Normal' ? 'text-emerald-800 font-bold' : ''}>
                    Normal
                  </span>
                  <span className={metrics.bmiStatus === 'Berlebih' ? 'text-amber-800 font-bold' : ''}>
                    Berlebih
                  </span>
                  <span className={metrics.bmiStatus === 'Obesitas' ? 'text-rose-800 font-bold' : ''}>
                    Obesitas
                  </span>
                </div>
              </div>
            </article>

            {/* 2. Metode Perhitungan Target Card */}
            <article className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-slate-100 p-4 sm:p-6 shadow-sm flex flex-col gap-3.5 sm:gap-4">
              <header className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-xl font-bold text-indigo-600 leading-snug">
                  Metode Perhitungan Target
                </h2>
                <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-semibold tabular-nums whitespace-nowrap shrink-0">
                  {metrics.targetCalories.toLocaleString('id-ID')} kkal
                </span>
              </header>

              <ol className="flex flex-col gap-2.5 sm:gap-3">
                <li className="flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-indigo-600 text-xs font-bold tabular-nums shrink-0">
                      1
                    </span>
                    <span className="text-xs sm:text-sm text-slate-800 truncate">
                      BMR Mifflin-St Jeor
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                    {metrics.bmr.toLocaleString('id-ID')} kkal
                  </span>
                </li>

                <li className="flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-indigo-600 text-xs font-bold tabular-nums shrink-0">
                      2
                    </span>
                    <span className="text-xs sm:text-sm text-slate-800 truncate">
                      Kebutuhan Harian TDEE
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                    {metrics.tdee.toLocaleString('id-ID')} kkal
                  </span>
                </li>

                <li className="flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-indigo-600 text-xs font-bold tabular-nums shrink-0">
                      3
                    </span>
                    <span className="text-xs sm:text-sm text-slate-800 truncate">
                      Penyesuaian Target
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-indigo-600 tabular-nums whitespace-nowrap shrink-0">
                    {selectedGoal.offset > 0 ? `+${selectedGoal.offset}` : selectedGoal.offset} kkal
                  </span>
                </li>

                <li className="flex flex-col gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-indigo-600 text-xs font-bold tabular-nums shrink-0">
                      4
                    </span>
                    <span className="text-xs sm:text-sm text-slate-800">Rasio Makro Harian</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-8">
                    <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                      30% Protein
                    </span>
                    <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                      45% Karbo
                    </span>
                    <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 text-[11px] sm:text-xs font-semibold tabular-nums">
                      25% Lemak
                    </span>
                  </div>
                </li>
              </ol>
            </article>
          </aside>
        </div>
      </main>

      {/* Modal Panduan Perhitungan */}
      {showGuideModal && (
        <div
          onClick={() => setShowGuideModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-2xl sm:rounded-3xl border border-slate-200 max-w-lg w-full max-h-[85vh] overflow-y-auto p-5 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="Tutup panduan"
              className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 active:bg-slate-200 transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
              </svg>
            </button>

            <h3 className="text-lg sm:text-xl font-bold text-slate-900 pr-8 mb-3">
              Panduan Perhitungan Nutrisi
            </h3>
            <div className="space-y-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <p>
                <strong className="text-slate-900">1. BMR (Basal Metabolic Rate):</strong> Energi minimum yang dibutuhkan tubuh saat beristirahat penuh, dihitung menggunakan rumus <em>Mifflin-St Jeor</em>.
              </p>
              <p>
                <strong className="text-slate-900">2. TDEE (Total Daily Energy Expenditure):</strong> Total kalori harian setelah dikalikan faktor intensitas aktivitas fisik mingguan Anda.
              </p>
              <p>
                <strong className="text-slate-900">3. Penyesuaian Target:</strong> Defisit kalori (-250 hingga -500 kkal) digunakan untuk menurunkan lemak, sedangkan surplus (+200 hingga +500 kkal) mendukung peningkatan massa otot dan berat badan.
              </p>
              <p>
                <strong className="text-slate-900">4. Rasio Makronutrisi:</strong> Pembagian standar 30% Protein (4 kkal/g), 45% Karbohidrat (4 kkal/g), dan 25% Lemak (9 kkal/g) untuk menjaga keseimbangan energi dan pemulihan otot.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-6 w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
