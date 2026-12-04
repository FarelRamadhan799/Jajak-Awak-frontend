'use client';
import { useState } from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import {
  Flame,
  ArrowRight,
  CheckCircle2,
  Drumstick,
  Droplet,
  Wheat,
  ScanLine,
  Dumbbell,
  FileUp,
  PlayCircle,
  TrendingUp,
  Calculator,
  UserCheck,
  CalendarCheck,
  LineChart,
  Menu,
  X,
} from 'lucide-react';

export default function LandingPage() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased overflow-x-clip">
      {/* 1. Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200 h-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          {/* Left: Logo */}
          <BrandLogo onClick={() => setIsMobileMenuOpen(false)} />

          {/* Center Links (Desktop) */}
          <nav aria-label="Navigasi Halaman" className="hidden md:flex items-center gap-8">
            <a
              href="#fitur"
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Fitur
            </a>
            <a
              href="#analitik"
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Analitik
            </a>
            <a
              href="#cara-kerja"
              className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Cara Kerja
            </a>
          </nav>

          {/* Right CTAs & Mobile Burger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/login"
              className="px-3 sm:px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="hidden sm:inline-flex px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
            >
              Mulai Gratis
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-controls="landing-mobile-menu"
              aria-label={isMobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <>
            <div
              onClick={() => setIsMobileMenuOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 top-16 bg-slate-900/25 backdrop-blur-[1px] z-30 md:hidden"
            />
            <nav
              id="landing-mobile-menu"
              aria-label="Navigasi Mobile"
              className="relative z-40 md:hidden bg-white border-t border-slate-100 px-4 pt-3 pb-5 shadow-xl flex flex-col gap-1.5"
            >
              <a
                href="#fitur"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Fitur
              </a>
              <a
                href="#analitik"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Analitik
              </a>
              <a
                href="#cara-kerja"
                onClick={() => setIsMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cara Kerja
              </a>
              <div className="my-1.5 border-t border-slate-100" />
              <Link
                href="/register"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full text-center px-4 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold shadow-sm"
              >
                Mulai Gratis
              </Link>
            </nav>
          </>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* 2. Hero Section */}
        <section
          aria-label="Pengenalan Jajak Awak"
          className="relative overflow-hidden bg-gradient-to-br from-sky-50 via-white to-emerald-50 border-b border-slate-200"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm">
                <Flame className="w-4 h-4 text-emerald-600 fill-emerald-600" aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-600">
                  Jurnal Nutrisi &amp; Kebugaran Terpadu
                </span>
              </span>

              <div className="flex flex-col gap-4">
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight text-balance">
                  Pantau Nutrisi &amp; Latihan Lebih Terukur.{' '}
                  <span className="text-indigo-600">Tubuhmu adalah Aset Berharga.</span>
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed text-pretty max-w-xl">
                  Hitung target kalori otomatis, scan nutrisi makanan, catat latihan beban &amp;
                  kardio (.GPX), hingga pantau grafik progres tubuh dalam satu tempat.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <Link
                  href="/register"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
                >
                  <span>Mulai Sekarang</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#fitur"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-semibold hover:bg-slate-100 transition-colors"
                >
                  <span>Lihat Fitur</span>
                </a>
              </div>

              {/* Trust Micro-Metrics Row */}
              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Mifflin-St Jeor TDEE</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sky-600" aria-hidden="true" />
                  <span>Import File .GPX</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                  <span>Scan Nutrisi Instan</span>
                </span>
              </div>
            </div>

            {/* Right Column: Interactive App UI Preview Mockup */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col gap-5">
                {/* Mockup Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold">
                    <Flame className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" aria-hidden="true" />
                    <span>12 Hari Konsisten</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    Target Harian · 2.200 kcal
                  </span>
                </div>

                {/* Ringkasan Nutrisi Preview */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-end justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-slate-500">Ringkasan Nutrisi</span>
                      <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
                        650 kcal{' '}
                        <span className="text-sm font-semibold text-slate-600">tersisa</span>
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-indigo-600 tabular-nums">
                      1.550 / 2.200 kcal
                    </span>
                  </div>

                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-600"
                      style={{ width: '70.4%' }}
                    />
                  </div>
                </div>

                {/* 3 Compact Macro Cards Side by Side */}
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3 tabular-nums">
                  <div className="rounded-2xl bg-emerald-50 p-3 sm:p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-800">Protein</span>
                      <Drumstick className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-emerald-800">110g / 140g</span>
                    <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: '78.5%' }} />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-rose-50 p-3 sm:p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-rose-800">Lemak</span>
                      <Droplet className="w-4 h-4 text-rose-600" aria-hidden="true" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-rose-800">42g / 60g</span>
                    <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                      <div className="h-full rounded-full bg-rose-600" style={{ width: '70%' }} />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-sky-50 p-3 sm:p-3.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-sky-800">Karbo</span>
                      <Wheat className="w-4 h-4 text-sky-600" aria-hidden="true" />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-sky-800">165g / 220g</span>
                    <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                      <div className="h-full rounded-full bg-sky-600" style={{ width: '75%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Core Features Section (2x2 Bento Grid) */}
        <section
          id="fitur"
          aria-label="Fitur Utama"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 flex flex-col gap-10"
        >
          <div className="flex flex-col items-center text-center gap-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold">
              Fitur Lengkap
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Semua Kebutuhan Fitness dalam Satu Jurnal
            </h2>
            <p className="text-sm sm:text-base text-slate-600 text-balance">
              Dirancang agar pencatatan nutrisi, latihan, dan progres tubuh terasa cepat dan bebas
              ribet setiap hari.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Ringkasan Kalori & Scan Makanan */}
            <article className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                    <ScanLine className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    Ringkasan Kalori &amp; Scan Makanan
                  </h3>
                </div>
                <p className="text-sm text-slate-600">
                  Pantau sisa kalori dan rasio makro harian secara real-time, lengkap dengan
                  pemindai label nutrisi kemasan instan.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1 tabular-nums">
                  <span className="text-xs font-semibold text-slate-500">
                    Scan Label Gizi Terakhir
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    Susu Oat Barista · 120 kcal
                  </span>
                  <span className="text-xs font-medium text-emerald-800">
                    P 3g · K 16g · L 5g
                  </span>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold shrink-0">
                  Terdeteksi
                </span>
              </div>
            </article>

            {/* Card 2: Jurnal Fitness Beban & Kardio */}
            <article className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Dumbbell className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    Jurnal Fitness Beban &amp; Kardio
                  </h3>
                </div>
                <p className="text-sm text-slate-600">
                  Filter gerakan berdasarkan otot, tonton panduan video teknik gerakan, dan impor
                  rute lari atau bersepeda dari file .GPX.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-xs font-semibold">
                      Dada
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-medium">
                      Punggung
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-medium">
                      Kaki
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-medium">
                      Kardio
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 text-xs font-semibold">
                    <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Import File .GPX</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayCircle className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      Panduan Teknik: Incline Dumbbell Press
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
                    02:14
                  </span>
                </div>
              </div>
            </article>

            {/* Card 3: Pelacak Progres & Analitik Tubuh */}
            <article
              id="analitik"
              className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    Pelacak Progres &amp; Analitik Tubuh
                  </h3>
                </div>
                <p className="text-sm text-slate-600">
                  Pantau tren berat badan moving-average agar fluktuasi air harian tidak mengecoh,
                  plus grafik volume latihan 7 hari.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-2 gap-4 items-end">
                {/* Mini Weight Line Chart */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-slate-600">Tren Berat Badan</span>
                  <svg
                    viewBox="0 0 140 48"
                    className="w-full h-12"
                    aria-label="Grafik tren berat badan menurun stabil"
                  >
                    <polyline
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      points="0,42 140,42"
                    />
                    <polyline
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points="6,14 28,18 52,16 76,24 100,26 128,34"
                    />
                    <circle cx="128" cy="34" r="3.5" fill="#0284C7" />
                  </svg>
                  <span className="text-xs font-bold text-sky-800 tabular-nums">
                    68.5 kg (-1.4 kg)
                  </span>
                </div>

                {/* 7-Day Volume Bar Chart */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-slate-600">Volume 7 Hari</span>
                  <div className="h-12 flex items-end justify-between gap-1.5 pt-2">
                    <span className="flex-1 bg-indigo-100 rounded-t-sm h-5" />
                    <span className="flex-1 bg-indigo-600 rounded-t-sm h-8" />
                    <span className="flex-1 bg-indigo-100 rounded-t-sm h-4" />
                    <span className="flex-1 bg-indigo-600 rounded-t-sm h-10" />
                    <span className="flex-1 bg-indigo-600 rounded-t-sm h-7" />
                    <span className="flex-1 bg-indigo-100 rounded-t-sm h-6" />
                    <span className="flex-1 bg-blue-600 rounded-t-sm h-11" />
                  </div>
                  <span className="text-xs font-bold text-indigo-600 tabular-nums">
                    18.420 kg total
                  </span>
                </div>
              </div>
            </article>

            {/* Card 4: Kalkulator BMI, BMR & TDEE Otomatis */}
            <article className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Calculator className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    Kalkulator BMI, BMR &amp; TDEE Otomatis
                  </h3>
                </div>
                <p className="text-sm text-slate-600">
                  Hitung kebutuhan kalori harian (Mifflin-St Jeor) dan kategori BMI secara otomatis
                  sesuai tinggi, berat, dan aktivitas Anda.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                  <span className="text-slate-900">BMI Anda: 22.3 (Normal)</span>
                  <span className="text-amber-800">TDEE: 2.350 kcal</span>
                </div>
                {/* 4-Segment Color-Coded BMI Bar */}
                <div className="relative pt-1">
                  <div className="grid grid-cols-4 gap-1 h-2.5 rounded-full overflow-hidden">
                    <span className="bg-sky-600" />
                    <span className="bg-emerald-600" />
                    <span className="bg-amber-600" />
                    <span className="bg-rose-600" />
                  </div>
                  <div className="grid grid-cols-4 gap-1 mt-1.5 text-center text-xs font-medium text-slate-500">
                    <span>Kurus</span>
                    <span className="font-bold text-emerald-800">Normal</span>
                    <span>Berlebih</span>
                    <span>Obesitas</span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* 4. How It Works Section (3 Horizontal Step Cards) */}
        <section
          id="cara-kerja"
          aria-label="Cara Kerja"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 flex flex-col gap-8"
        >
          <div className="flex flex-col items-center text-center gap-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Mulai dalam 3 Langkah Mudah
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Tanpa pengaturan rumit—langsung terukur sejak hari pertama.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-3">
              <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <UserCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-slate-900">1. Isi Data Fisik &amp; Target</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sistem menghitung BMR, TDEE, dan pembagian makro (30% Protein, 45% Karbo, 25% Lemak)
                secara otomatis.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CalendarCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-slate-900">
                2. Catat Makan &amp; Latihan Harian
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Tambah makanan manual atau scan kemasan, lalu log set, repetisi, beban, atau rute
                lari .GPX.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-3">
              <span className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <LineChart className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-bold text-slate-900">
                3. Evaluasi Grafik &amp; Konsistensi
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pantau tren berat badan rata-rata, volume angkatan 7 sesi terakhir, dan pertahankan
                streak harian.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Bottom Conversion Banner */}
        <section aria-label="Ajakan Bergabung" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="rounded-3xl border border-slate-200 bg-gradient-to-r from-sky-50 via-white to-emerald-50 p-7 sm:p-12 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Siap Memulai Perjalanan Sehatmu?
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Gratis digunakan untuk mencatat nutrisi dan progres latihan harian Anda.
              </p>
            </div>
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity shrink-0"
            >
              <span>Buat Akun Sekarang</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* Minimalist White Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center">
              <svg className="w-4 h-4" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="m320-80 40-280H160l360-520h80l-40 320h240L400-80h-80Z" />
              </svg>
            </span>
            <span className="font-bold text-sm text-slate-900">Jajak Awak</span>
            <span className="text-xs text-slate-500">· © 2026 Jajak Awak Indonesia</span>
          </div>

          <nav
            aria-label="Tautan Footer"
            className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-600"
          >
            <a href="#fitur" className="hover:text-slate-900 transition-colors">
              Fitur
            </a>
            <a href="#analitik" className="hover:text-slate-900 transition-colors">
              Analitik
            </a>
            <a href="#cara-kerja" className="hover:text-slate-900 transition-colors">
              Cara Kerja
            </a>
            <Link href="/login" className="hover:text-slate-900 transition-colors">
              Masuk
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}