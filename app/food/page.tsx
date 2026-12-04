'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import Link from 'next/link';
import api from '../../lib/api';
import FoodScannerButton from '@/components/FoodScannerButton';
import { FoodCardSkeleton } from '@/components/Skeleton';

export default function FoodSearch() {
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  const [selectedFood, setSelectedFood] = useState<any | null>(null);
  const [showManual, setShowManual] = useState(false);
  const emptyManual = { name: '', serving_grams: '', calories: '', protein: '', carbs: '', fat: '' };
  const [manualFood, setManualFood] = useState(emptyManual);
  const [logData, setLogData] = useState({
    amount_grams: 100,
    meal_type: 'sarapan',
  });
  const [isSaving, setIsSaving] = useState(false);

  const searchRequestId = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [featuredFoods, setFeaturedFoods] = useState<any[]>([]);
  const [isFeaturedLoading, setIsFeaturedLoading] = useState(true);

  const router = useRouter();

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const response = await api.get('tracker/foods/featured/');
        const rawResults = response.data.results || response.data || [];

        const mapped = rawResults.map((food: any) => ({
          id: food.id,
          product_name: food.name,
          brands: 'Populer',
          serving_size_grams: Number(food.serving_size_grams) || 100,
          calories_per_100g: Number(food.calories),
          protein_per_100g: Number(food.protein).toFixed(1),
          carbs_per_100g: Number(food.carbs).toFixed(1),
          fat_per_100g: Number(food.fat).toFixed(1),
        }));

        setFeaturedFoods(mapped);
      } catch (err) {
        console.error('Gagal memuat makanan umum:', err);
      } finally {
        setIsFeaturedLoading(false);
      }
    };

    fetchFeatured();
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setFoods([]);
      setHasSearched(false);
      return;
    }

    const timeout = setTimeout(() => {
      runSearch(query);
    }, 500);

    return () => clearTimeout(timeout);
  }, [query]);

  const fetchFoodDataWithRetry = async (searchQuery: string, retries: number = 2, delay: number = 800) => {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await api.get(`tracker/search-food/?q=${encodeURIComponent(searchQuery)}`);
        const rawResults = response.data.results || [];

        if (rawResults.length > 0 || i === retries - 1) {
          return rawResults;
        }

        await new Promise((res) => setTimeout(res, delay));
      } catch (err) {
        if (i === retries - 1) throw err;
        await new Promise((res) => setTimeout(res, delay));
      }
    }
    return [];
  };

  const runSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setFoods([]);
      setHasSearched(false);
      return;
    }

    const currentRequestId = ++searchRequestId.current;

    setIsLoading(true);
    setError('');
    setHasSearched(true);

    try {
      const [localRes, offResults] = await Promise.all([
        api.get(`tracker/foods/?search=${encodeURIComponent(searchQuery)}`),
        fetchFoodDataWithRetry(searchQuery),
      ]);

      if (currentRequestId !== searchRequestId.current) return;

      const sourceMap: Record<string, string> = {
        tkpi: 'TKPI',
        off: 'Tersimpan',
        admin: 'Admin',
        scan: 'Scan AI',
        manual: 'Input Manual',
      };

      const localFoods = (localRes.data.results || localRes.data || []).map((food: any) => ({
        id: food.id,
        product_name: food.name,
        brands: sourceMap[food.source] || 'Tersimpan',
        serving_size_grams: Number(food.serving_size_grams) || 100,
        calories_per_100g: Number(food.calories),
        protein_per_100g: Number(food.protein).toFixed(1),
        carbs_per_100g: Number(food.carbs).toFixed(1),
        fat_per_100g: Number(food.fat).toFixed(1),
      }));

      const uniqueFoods: any[] = [...localFoods];
      const seenNames = new Set(localFoods.map((f: any) => f.product_name.toLowerCase().trim()));

      for (const food of offResults) {
        const foodName = food.name || food.product_name || 'Tanpa Nama';
        const normalizedName = foodName.toLowerCase().trim();

        if (normalizedName && !seenNames.has(normalizedName)) {
          seenNames.add(normalizedName);

          uniqueFoods.push({
            product_name: foodName,
            brands: food.brand || food.brands || 'OFF',
            external_id: food.external_id,
            serving_size_grams: Number(food.serving_size_grams) || 100,
            calories_per_100g: Number(food.calories || 0),
            protein_per_100g: Number(food.protein || 0).toFixed(1),
            carbs_per_100g: Number(food.carbs || 0).toFixed(1),
            fat_per_100g: Number(food.fat || 0).toFixed(1),
          });
        }
      }

      setFoods(uniqueFoods);
    } catch (err) {
      if (currentRequestId !== searchRequestId.current) return;
      console.error('Error Detail:', err);
      setError('Gagal mengambil data dari server. Pastikan backend menyala.');
    } finally {
      if (currentRequestId === searchRequestId.current) {
        setIsLoading(false);
      }
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch(query);
  };

  const handleClearSearch = () => {
    searchRequestId.current++;
    setQuery('');
    setFoods([]);
    setHasSearched(false);
    setError('');
    searchInputRef.current?.focus();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualFood.name.trim()) return;

    const serving = Number(manualFood.serving_grams);
    if (!serving || serving <= 0) return;

    const food = {
      product_name: manualFood.name.trim(),
      brands: 'Input Manual',
      serving_size_grams: serving,
      calories_per_100g: Number(manualFood.calories) || 0,
      protein_per_100g: (Number(manualFood.protein) || 0).toFixed(2),
      carbs_per_100g: (Number(manualFood.carbs) || 0).toFixed(2),
      fat_per_100g: (Number(manualFood.fat) || 0).toFixed(2),
      source: 'manual',
    };

    setLogData((prev) => ({ ...prev, amount_grams: serving }));
    setShowManual(false);
    setManualFood(emptyManual);
    setSelectedFood(food);
  };

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFood) return;

    setIsSaving(true);
    try {
      let foodItemId = selectedFood.id;

      if (!foodItemId) {
        const foodPayload = {
          name: selectedFood.product_name,
          serving_size_grams: selectedFood.serving_size_grams ?? 100,
          calories: Number(selectedFood.calories_per_100g).toFixed(2),
          protein: parseFloat(selectedFood.protein_per_100g),
          carbs: parseFloat(selectedFood.carbs_per_100g),
          fat: parseFloat(selectedFood.fat_per_100g),
          source: selectedFood.source || 'manual',
          external_id: selectedFood.external_id || null,
        };
        const foodResponse = await api.post('tracker/foods/', foodPayload);
        foodItemId = foodResponse.data.id;
      }

      const logPayload = {
        food_item: foodItemId,
        amount_grams: parseFloat(logData.amount_grams.toString()),
        meal_type: logData.meal_type,
      };
      await api.post('tracker/food-logs/', logPayload);

      toast.success(`${selectedFood.product_name} berhasil dicatat!`);
      router.push('/');
    } catch (err: any) {
      console.error('Gagal mencatat: ', err.response?.data || err.message);
      toast.error('Gagal mencatat makanan. Periksa kembali data.');
    } finally {
      setIsSaving(false);
      setSelectedFood(null);
    }
  };

  const servingBase = selectedFood?.serving_size_grams ?? 100;
  const totalKcal = selectedFood
    ? Math.round((logData.amount_grams / servingBase) * selectedFood.calories_per_100g)
    : 0;

  const activeList = hasSearched ? foods : featuredFoods;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased pb-10 sm:pb-12">
      {/* 1. Sticky Top Header (Seragam max-w-6xl) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/"
              aria-label="Kembali ke Dasbor"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
            >
              {/* Material Symbol: arrow_back */}
              <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="m313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z" />
              </svg>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                Cari Makanan
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Centered Container (Seragam max-w-6xl) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col gap-4 sm:gap-5">
        {/* 2. Search & Quick-Action Card */}
        <section
          aria-label="Pencarian Makanan"
          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm"
        >
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              {/* Material Symbol: search */}
              <svg
                className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                viewBox="0 -960 960 960"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
              </svg>

              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cari nama makanan"
                placeholder="Cari nasi merah, dada ayam, pisang..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-10 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 focus:bg-white transition-colors"
                required
              />

              {query.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                >
                  {/* Material Symbol: close */}
                  <svg className="w-4 h-4" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                    <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
                  </svg>
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-70 shrink-0"
            >
              {isLoading ? 'Mencari...' : 'Cari'}
            </button>
          </form>

          {/* Bottom Utility Quick Actions */}
          <div className="pt-4 mt-4 border-t border-slate-200 flex flex-col gap-3">
            <p className="text-xs font-medium text-slate-500">
              Makanan tidak ditemukan di daftar? Catat manual atau pindai kemasan:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="h-full flex items-center gap-3.5 bg-white rounded-xl border border-slate-200 p-3.5 hover:border-indigo-600 hover:bg-slate-50 transition-colors text-left group"
              >
                <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 text-indigo-600 shrink-0 group-hover:scale-105 transition-transform">
                  {/* Material Symbol: edit_note */}
                  <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                    <path d="M160-400v-80h280v80H160Zm0-160v-80h440v80H160Zm0-160v-80h440v80H160Zm360 520v-123l221-220q9-9 20-13t22-4q12 0 23 4.5t20 13.5l37 37q8 9 12.5 20t4.5 22q0 11-4 22.5T863-380L643-160H520Zm300-263-37-37 37 37ZM580-220h38l121-122-18-19-19-18-122 121v38Zm141-141-19-18 37 37-18-19Z" />
                  </svg>
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    Input Manual
                  </span>
                  <span className="text-xs text-slate-500">Isi kalori &amp; makro sendiri</span>
                </div>
              </button>

              <FoodScannerButton
                onResult={(scanned) => {
                  const serving = scanned.serving_size_grams ?? 100;
                  setLogData((prev) => ({ ...prev, amount_grams: serving }));
                  setSelectedFood({
                    ...scanned,
                    serving_size_grams: serving,
                    source: 'scan',
                  });
                }}
              />
            </div>
          </div>
        </section>

        {/* Pesan Error */}
        {error && (
          <div className="p-4 bg-rose-50 text-rose-800 rounded-2xl border border-rose-200 text-sm font-medium text-center">
            {error}
          </div>
        )}

        {/* 3. Food List Section */}
        <section aria-label="Daftar Makanan" className="flex flex-col gap-3.5 sm:gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {hasSearched ? 'Hasil Pencarian' : 'Makanan Populer'}
            </h2>
            {!isLoading && !(!hasSearched && isFeaturedLoading) && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold tabular-nums">
                {activeList.length} item
              </span>
            )}
          </div>

          {/* Loading State */}
          {(isLoading || (!hasSearched && isFeaturedLoading)) && (
            <FoodCardSkeleton count={hasSearched ? 3 : 4} />
          )}

          {/* Empty State: Featured */}
          {!hasSearched && !isFeaturedLoading && featuredFoods.length === 0 && (
            <div className="text-center py-10 bg-white rounded-2xl border border-slate-200">
              <p className="text-sm text-slate-500 font-medium">Belum ada daftar makanan populer.</p>
            </div>
          )}

          {/* Empty State: Search */}
          {hasSearched && !isLoading && foods.length === 0 && !error && (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 shadow-sm px-4">
              <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">Tidak Ditemukan</h3>
              <p className="text-sm text-slate-500">
                Data makanan &ldquo;{query}&rdquo; belum ada di database kami.
              </p>
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-xl text-sm border border-indigo-100 transition-colors"
              >
                + Input Makanan Manual
              </button>
            </div>
          )}

          {/* Food Cards List */}
          {!isLoading && !(!hasSearched && isFeaturedLoading) && activeList.length > 0 && (
            <div className="flex flex-col gap-3">
              {activeList.map((food, index) => {
                const servingGrams = food.serving_size_grams ?? 100;
                return (
                  <article
                    key={food.id ?? `${food.product_name}-${index}`}
                    className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-indigo-600 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-11 h-11 rounded-xl bg-slate-100 text-indigo-600 flex items-center justify-center shrink-0">
                        {/* Material Symbol: restaurant */}
                        <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                          <path d="M280-80v-366q-51-14-85.5-56T160-600v-280h80v280h40v-280h80v280h40v-280h80v280q0 56-34.5 98T360-446v366h-80Zm400 0v-320H560v-280q0-83 58.5-141.5T760-880v800h-80Z" />
                        </svg>
                      </span>

                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                            {food.product_name}
                          </h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium tabular-nums">
                            {food.brands || 'Umum'} · {servingGrams}g
                          </span>
                        </div>

                        {/* Macro Pills (Matched to Dashboard Colors) */}
                        <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-semibold">
                            P: {food.protein_per_100g || 0}g
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] font-semibold">
                            K: {food.carbs_per_100g || 0}g
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 text-[11px] font-semibold">
                            L: {food.fat_per_100g || 0}g
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                      <div className="text-left sm:text-right tabular-nums">
                        <p className="text-lg font-bold text-slate-900">
                          {Math.round(food.calories_per_100g || 0)} kcal
                        </p>
                        <p className="text-[11px] font-medium text-slate-500">
                          per {servingGrams}g
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setLogData((p) => ({ ...p, amount_grams: servingGrams }));
                          setSelectedFood(food);
                        }}
                        className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-sm font-semibold shadow-2xs transition-colors"
                      >
                        + Catat
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Modal Konfirmasi Porsi & Waktu Makan */}
      {selectedFood && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-md p-6 sm:p-8 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setSelectedFood(null)}
              aria-label="Tutup modal"
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
              </svg>
            </button>

            <h2 className="text-2xl font-bold text-slate-900 mb-1 pr-8">{selectedFood.product_name}</h2>
            <p className="text-sm text-slate-500 mb-6 border-b border-slate-100 pb-4 tabular-nums">
              {Math.round(selectedFood.calories_per_100g)} kcal per {servingBase} gram · P {selectedFood.protein_per_100g}g · K {selectedFood.carbs_per_100g}g · L {selectedFood.fat_per_100g}g
            </p>

            <form onSubmit={handleConfirmSave} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Pilih Waktu Makan</label>
                <select
                  value={logData.meal_type}
                  onChange={(e) => setLogData({ ...logData, meal_type: e.target.value })}
                  className="w-full p-3.5 border text-slate-900 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50"
                >
                  <option value="sarapan">Sarapan</option>
                  <option value="makan siang">Makan Siang</option>
                  <option value="makan malam">Makan Malam</option>
                  <option value="cemilan">Cemilan</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Berapa Gram yang Anda Konsumsi?
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={logData.amount_grams}
                    onChange={(e) => setLogData({ ...logData, amount_grams: Number(e.target.value) })}
                    className="w-full p-3.5 pr-16 border text-slate-900 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50 text-lg font-bold tabular-nums"
                    required
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400 font-semibold">
                    gram
                  </div>
                </div>
                <p className="text-xs text-indigo-600 mt-2 font-semibold tabular-nums">
                  *Total Kalori yang dicatat: {totalKcal.toLocaleString('id-ID')} kcal
                </p>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3.5 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition-colors disabled:opacity-70"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan ke Jurnal'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Input Makanan Manual */}
      {showManual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-md p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowManual(false)}
              aria-label="Tutup modal"
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
                <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
              </svg>
            </button>

            <h2 className="text-2xl font-bold text-slate-900 mb-1 pr-8">Input Makanan Manual</h2>
            <p className="text-sm text-slate-500 mb-6 border-b border-slate-100 pb-4">
              Isi nilai gizi <span className="font-semibold text-slate-700">untuk satu porsi</span> yang Anda makan.
            </p>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Makanan</label>
                <input
                  type="text"
                  value={manualFood.name}
                  onChange={(e) => setManualFood({ ...manualFood, name: e.target.value })}
                  placeholder="Contoh: Nasi Goreng Kampung"
                  className="w-full p-3.5 border text-slate-900 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Berat per Porsi</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={manualFood.serving_grams}
                      onChange={(e) => setManualFood({ ...manualFood, serving_grams: e.target.value })}
                      placeholder="100"
                      className="w-full p-3.5 pr-14 border text-slate-900 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50"
                      required
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-400 text-xs font-semibold">
                      gram
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Kalori per Porsi</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={manualFood.calories}
                      onChange={(e) => setManualFood({ ...manualFood, calories: e.target.value })}
                      placeholder="250"
                      className="w-full p-3.5 pr-14 border text-slate-900 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50"
                      required
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-400 text-xs font-semibold">
                      kcal
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ['protein', 'Protein (g)'],
                    ['carbs', 'Karbo (g)'],
                    ['fat', 'Lemak (g)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">{label}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={manualFood[key]}
                      onChange={(e) => setManualFood({ ...manualFood, [key]: e.target.value })}
                      placeholder="0"
                      className="w-full p-3 border text-slate-900 border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 outline-none bg-slate-50"
                      required
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition-colors"
              >
                Lanjut
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}