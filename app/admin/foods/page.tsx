'use client';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../lib/api';
import { TableSkeleton } from '@/components/Skeleton';

interface FoodItem {
    id: number;
    name: string;
    serving_size_grams: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
    is_featured: boolean;
    source: string;
    is_verified: boolean;
    created_by_email: string | null;
    created_at: string | null;
}

interface Nutri {
    name: string;
    serving_size_grams: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

interface ReviewResult {
    verdict: 'ok' | 'fix';
    reasons: string[];
    local_issues: string[];
    suggestion_issues: string[];
    current: Nutri;
    suggested: Nutri;
}

const NUTRI_FIELDS: { key: keyof Nutri; label: string }[] = [
    { key: 'serving_size_grams', label: 'Porsi (g)' },
    { key: 'calories', label: 'Kalori' },
    { key: 'protein', label: 'Protein (g)' },
    { key: 'carbs', label: 'Karbo (g)' },
    { key: 'fat', label: 'Lemak (g)' },
];

const SOURCES = [
    { value: 'all', label: 'Semua' },
    { value: 'manual', label: 'Input Manual' },
    { value: 'scan', label: 'Scan AI' },
    { value: 'admin', label: 'Admin' },
    { value: 'off', label: 'Open Food Facts' },
    { value: 'tkpi', label: 'TKPI' },
];

const sourceLabel = (v: string) => SOURCES.find((s) => s.value === v)?.label || v;

const sourceColor: Record<string, string> = {
    manual: 'bg-amber-50 text-amber-700 border-amber-100',
    scan: 'bg-violet-50 text-violet-700 border-violet-100',
    admin: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    off: 'bg-sky-50 text-sky-700 border-sky-100',
    tkpi: 'bg-emerald-50 text-emerald-700 border-emerald-100',
};

const formatDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

const emptyForm = {
    name: '',
    serving_size_grams: '100',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    is_featured: false,
};

export default function AdminFoods() {
    const [foods, setFoods] = useState<FoodItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [nextUrl, setNextUrl] = useState<string | null>(null);
    const [prevUrl, setPrevUrl] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [formData, setFormData] = useState(emptyForm);
    const [isSaving, setIsSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<FoodItem | null>(null);
    const [detailTarget, setDetailTarget] = useState<FoodItem | null>(null);
    const [sourceFilter, setSourceFilter] = useState('all');
    const [onlyUnverified, setOnlyUnverified] = useState(false);
    const [onlyFeatured, setOnlyFeatured] = useState(false);
    const [isEstimating, setIsEstimating] = useState(false);
    const [estimateNote, setEstimateNote] = useState('');
    const [reviewTarget, setReviewTarget] = useState<FoodItem | null>(null);
    const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
    const [isReviewing, setIsReviewing] = useState(false);
    const [isApplying, setIsApplying] = useState(false);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [sourceCounts, setSourceCounts] = useState<Record<string, number>>({});

    const fetchStats = async () => {
        try {
            const res = await api.get('tracker/foods/stats/');
            setSourceCounts(res.data);
        } catch (err) {
            console.error('Gagal memuat statistik makanan', err);
        }
    };

    const fetchFoods = async (url?: string) => {
        setIsLoading(true);
        try {
            let targetUrl = url;
            if (!targetUrl) {
                const params = new URLSearchParams();
                if (search.trim()) params.append('search', search.trim());
                if (sourceFilter !== 'all') params.append('source', sourceFilter);
                if (onlyUnverified) params.append('is_verified', 'false');
                if (onlyFeatured) params.append('is_featured', 'true');

                const qs = params.toString();
                targetUrl = qs ? `tracker/foods/?${qs}` : 'tracker/foods/';
            }

            const res = await api.get(targetUrl);
            setFoods(res.data.results || res.data || []);
            setTotalCount(res.data.count ?? (res.data.results?.length || 0));
            setNextUrl(res.data.next || null);
            setPrevUrl(res.data.previous || null);
        } catch (err) {
            console.error(err);
            toast.error('Gagal memuat daftar makanan');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchFoods();
        }, 300);
        return () => clearTimeout(timer);
    }, [search, sourceFilter, onlyUnverified, onlyFeatured]);

    const openAddForm = () => {
        setEditingId(null);
        setFormData(emptyForm);
        setShowForm(true);
    };

    const openEditForm = (food: FoodItem) => {
        setEditingId(food.id);
        setFormData({
            name: food.name,
            serving_size_grams: food.serving_size_grams,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            is_featured: food.is_featured,
        });
        setShowForm(true);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const payload = {
            name: formData.name,
            serving_size_grams: parseFloat(formData.serving_size_grams),
            calories: parseFloat(formData.calories),
            protein: parseFloat(formData.protein),
            carbs: parseFloat(formData.carbs),
            fat: parseFloat(formData.fat),
            is_featured: formData.is_featured,
        };

        try {
            if (editingId) {
                await api.patch(`tracker/foods/${editingId}/`, payload);
                toast.success('Makanan berhasil diperbarui');
            } else {
                await api.post('tracker/foods/', { ...payload, source: 'admin', is_verified: true });
                toast.success('Makanan berhasil ditambahkan');
                fetchStats();
            }
            setShowForm(false);
            fetchFoods();
        } catch (err: any) {
            console.error(err.response?.data || err.message);
            toast.error('Gagal menyimpan makanan');
        } finally {
            setIsSaving(false);
        }
    };

    const toggleFeatured = async (food: FoodItem) => {
        try {
            await api.patch(`tracker/foods/${food.id}/`, { is_featured: !food.is_featured });
            setFoods((prev) => prev.map((f) => (f.id === food.id ? { ...f, is_featured: !f.is_featured } : f)));
        } catch (err) {
            console.error(err);
            toast.error('Gagal mengubah status featured');
        }
    };

    const toggleVerified = async (food: FoodItem) => {
        try {
            await api.patch(`tracker/foods/${food.id}/`, { is_verified: !food.is_verified });
            setFoods((prev) => prev.map((f) => (f.id === food.id ? { ...f, is_verified: !f.is_verified } : f)));
        } catch (err) {
            console.error(err);
            toast.error('Gagal mengubah status verifikasi');
        }
    };

    const handleEstimate = async () => {
        if (!formData.name.trim()) return;
        setIsEstimating(true);
        setEstimateNote('');
        try {
            const res = await api.post(
                'tracker/admin-ai/estimate/',
                { name: formData.name, serving_size_grams: parseFloat(formData.serving_size_grams) || 100 },
                { timeout: 60000 }
            );
            const d = res.data;
            setFormData((prev) => ({
                ...prev,
                name: d.name || prev.name,
                calories: String(d.calories),
                protein: String(d.protein),
                carbs: String(d.carbs),
                fat: String(d.fat),
            }));
            setEstimateNote([d.note, ...(d.issues || [])].filter(Boolean).join(' '));
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Gagal mengisi dengan AI');
        } finally {
            setIsEstimating(false);
        }
    };

    const openReview = async (food: FoodItem) => {
        setDetailTarget(null);
        setReviewTarget(food);
        setReviewResult(null);
        setIsReviewing(true);
        try {
            const res = await api.post('tracker/admin-ai/review/', { id: food.id }, { timeout: 60000 });
            setReviewResult(res.data);
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Gagal meninjau dengan AI');
            setReviewTarget(null);
        } finally {
            setIsReviewing(false);
        }
    };

    const closeReview = () => {
        setReviewTarget(null);
        setReviewResult(null);
    };

    const applyReview = async (useSuggestion: boolean) => {
        if (!reviewTarget || !reviewResult) return;
        setIsApplying(true);
        try {
            const body = useSuggestion
                ? { ...reviewResult.suggested, is_verified: true }
                : { is_verified: true };
            await api.patch(`tracker/foods/${reviewTarget.id}/`, body);
            toast.success(useSuggestion ? 'Saran diterapkan dan makanan terverifikasi' : 'Makanan terverifikasi');
            closeReview();
            fetchFoods();
        } catch (err: any) {
            console.error(err.response?.data || err.message);
            toast.error('Gagal menyimpan');
        } finally {
            setIsApplying(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await api.delete(`tracker/foods/${deleteTarget.id}/`);
            toast.success('Makanan berhasil dihapus');
            setFoods((prev) => prev.filter((f) => f.id !== deleteTarget.id));
            fetchStats();
        } catch (err) {
            console.error(err);
            toast.error('Gagal menghapus makanan');
        } finally {
            setDeleteTarget(null);
        }
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <h2 className="text-2xl font-bold text-slate-800">Kelola Makanan</h2>
                <button onClick={openAddForm} className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors">+ Tambah Makanan</button>
            </div>

            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama makanan..." className="w-full mb-6 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-black outline-none focus:ring-2 focus:ring-indigo-500" />

            <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="flex bg-white border border-slate-200 rounded-xl p-1 text-xs font-semibold overflow-x-auto max-w-full">
                    {SOURCES.map((s) => {
                        const count = sourceCounts[s.value] ?? 0;
                        return (
                            <button key={s.value} type="button" onClick={() => setSourceFilter(s.value)} className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${sourceFilter === s.value ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-700'}`}>
                                {s.label} ({count})
                            </button>
                        );
                    })}
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={onlyUnverified} onChange={(e) => setOnlyUnverified(e.target.checked)} className="w-4 h-4 rounded text-indigo-600" />
                    Belum terverifikasi
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={onlyFeatured} onChange={(e) => setOnlyFeatured(e.target.checked)} className="w-4 h-4 rounded text-indigo-600" />
                    Unggulan
                </label>
            </div>

            {isLoading ? <TableSkeleton rows={6} cols={6} /> : (
                <>
                    <div className="hidden xl:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-slate-500 text-left">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Nama</th>
                                        <th className="px-4 py-3 font-semibold">Porsi</th>
                                        <th className="px-4 py-3 font-semibold">Kalori</th>
                                        <th className="px-4 py-4 font-semibold">Sumber</th>
                                        <th className="px-4 py-4 font-semibold">Ditambahkan</th>
                                        <th className="px-4 py-4 font-semibold">Verifikasi</th>
                                        <th className="px-4 py-3 font-semibold text-center">Unggulan</th>
                                        <th className="px-4 py-3 font-semibold text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {foods.map((food) => (
                                        <tr key={food.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-slate-800">{food.name}</td>
                                            <td className="px-4 py-3 text-slate-500">{food.serving_size_grams}g</td>
                                            <td className="px-4 py-3 text-slate-500">{Math.round(Number(food.calories))}</td>
                                            <td className="px-4 py-3">
                                                <span className={`text-xs font-semibold px-2 py-1 rounded-lg border whitespace-nowrap ${sourceColor[food.source] || 'bg-slate-50 text-slate-600 border-slate-100'}`}>
                                                    {sourceLabel(food.source)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <p className="text-xs text-slate-600 truncate max-w-45">{food.created_by_email}</p>
                                                <p className="text-[11px] text-slate-400">{formatDate(food.created_at)}</p>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button type="button" onClick={() => toggleVerified(food)} className={`text-xs font-semibold px-2 py-1 rounded-lg border whitespace-nowrap transition-colors ${food.is_verified ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}>
                                                    {food.is_verified ? 'Terverifikasi' : 'Tinjau'}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button type="button" onClick={() => toggleFeatured(food)} className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-200 ${food.is_featured ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                                                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${food.is_featured ? 'translate-x-4' : 'translate-x-0.5'}`}></span>
                                                </button>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDetailTarget(food)}
                                                        title="Detail"
                                                        aria-label={`Detail ${food.name}`}
                                                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditForm(food)}
                                                        title="Edit"
                                                        aria-label={`Edit ${food.name}`}
                                                        className="p-2 rounded-lg text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 transition-colors"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(food)}
                                                        title="Hapus"
                                                        aria-label={`Hapus ${food.name}`}
                                                        className="p-2 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {foods.length === 0 && (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                                                Tidak ada makanan ditemukan.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="xl:hidden space-y-3">
                        {foods.map((food) => (
                            <div key={food.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-slate-800 truncate">{food.name}</h3>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {Math.round(Number(food.calories))} kcal · {food.serving_size_grams}g
                                        </p>
                                    </div>
                                    <span className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-lg border whitespace-nowrap ${sourceColor[food.source] || 'bg-slate-50 text-slate-600 border-slate-100'}`}>
                                        {sourceLabel(food.source)}
                                    </span>
                                </div>

                                <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                                    <p className="truncate">Oleh: <span className="text-slate-700">{food.created_by_email || '-'}</span></p>
                                    <p className="mt-0.5">Ditambahkan: <span className="text-slate-700">{formatDate(food.created_at)}</span></p>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-slate-600">Featured</span>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={food.is_featured}
                                            onClick={() => toggleFeatured(food)}
                                            className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-200 ${food.is_featured ? 'bg-indigo-600' : 'bg-slate-200'}`}
                                        >
                                            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${food.is_featured ? 'translate-x-4' : 'translate-x-0'}`}></span>
                                        </button>
                                    </div>

                                    <button type="button" onClick={() => toggleVerified(food)} className={`text-xs font-semibold px-2 py-1 rounded-lg border whitespace-nowrap transition-colors ${food.is_verified ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}>
                                        {food.is_verified ? 'Terverifikasi' : 'Tinjau'}
                                    </button>
                                </div>

                                <div className="mt-3 grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setDetailTarget(food)}
                                        title="Detail"
                                        aria-label={`Detail ${food.name}`}
                                        className="py-2 rounded-xl text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center justify-center"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openEditForm(food)}
                                        title="Edit"
                                        aria-label={`Edit ${food.name}`}
                                        className="py-2 rounded-xl text-indigo-600 bg-indigo-100 hover:bg-indigo-200 transition-colors flex items-center justify-center"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(food)}
                                        title="Hapus"
                                        aria-label={`Hapus ${food.name}`}
                                        className="py-2 rounded-xl text-red-600 bg-red-100 hover:bg-red-200 transition-colors flex items-center justify-center"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}

                        {foods.length === 0 && (
                            <div className="bg-white rounded-2xl border border-slate-100 py-10 text-center text-slate-400 text-sm">
                                Tidak ada makanan ditemukan.
                            </div>
                        )}
                    </div>
                </>
            )}

            {!isLoading && (nextUrl || prevUrl) && (
                <div className="flex justify-center items-center gap-4 mt-8 mb-6">
                    <button onClick={() => prevUrl && fetchFoods(prevUrl)} disabled={!prevUrl || isLoading} className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors">
                        Sebelumnya
                    </button>
                    <button onClick={() => nextUrl && fetchFoods(nextUrl)} disabled={!nextUrl || isLoading} className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors">
                        Selanjutnya
                    </button>
                </div>
            )}

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                        <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>

                        <h2 className="text-xl font-bold text-slate-800 mb-5">
                            {editingId ? 'Edit Makanan' : 'Tambah Makanan'}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Makanan</label>
                                <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">Berat Per Porsi (gram)</label>
                                <input type="number" name="serving_size_grams" value={formData.serving_size_grams} onChange={handleChange} min="1" step="any" className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                            </div>
                            <div>
                                <button type="button" onClick={handleEstimate} disabled={isEstimating || !formData.name.trim()} className="w-full py-2.5 rounded-xl text-sm font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-100 transition-colors disabled:opacity-50">
                                    {isEstimating ? 'AI sedang menghitung...' : 'Isi nutrisi dengan AI'}
                                </button>
                                {estimateNote && <p className="text-xs text-slate-500 mt-2">{estimateNote}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">Kalori Per Porsi</label>
                                <input type="number" name="calories" value={formData.calories} onChange={handleChange} min="1" step="any" className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Protein</label>
                                    <input type="number" name="protein" value={formData.protein} onChange={handleChange} min="0" step="any" className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Karbohidrat</label>
                                    <input type="number" name="carbs" value={formData.carbs} onChange={handleChange} min="0" step="any" className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Lemak</label>
                                    <input type="number" name="fat" value={formData.fat} onChange={handleChange} min="0" step="any" className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" name="is_featured" checked={formData.is_featured} onChange={handleChange} className="w-4 h-4 rounded text-indigo-600" />
                                <span className="text-sm font-medium text-slate-700">Tampilkan sebagai makanan awal</span>
                            </label>

                            <button type="submit" disabled={isSaving} className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all disabled:opacity-70">
                                {isSaving ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {reviewTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="relative bg-white rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                        <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 boder-b border-slate-100 shrink-0">
                            <button type="button" onClick={closeReview} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                            <h2 className="text-xl font-bold text-slate-800 pr-10">Tinjauan AI</h2>
                            <p className="text-sm text-slate-500 mt-0.5">{reviewTarget.name}</p>
                        </div>

                        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-5 space-y-5">
                            {isReviewing || !reviewResult ? (
                                <div className="flex flex-col items-center py-12 gap-3">
                                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violte-600"></div>
                                    <p className="text-sm text-slate-500">AI sedang memerikasa data...</p>
                                </div>
                            ) : (
                                <>
                                    <span className={`inline-block text-xs font-bold px-3 py-1.5 rounded-lg border ${reviewResult.verdict === 'ok' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                                        {reviewResult.verdict === 'ok' ? 'Data tampak wajar' : 'Ada yang perlu dikoreksi.'}
                                    </span>

                                    {reviewResult.local_issues.length > 0 && (
                                        <div className="bg-red-50 border border-red-100 rounded-2xl p-4">
                                            <p className="text-xs font-bold text-red-700 mb-1">Pemeriksaan otomatis</p>
                                            <ul className="text-sm text-red-700 list-disc list-inside soace-y-0.5">
                                                {reviewResult.local_issues.map((t, i) => <li key={i}>{t}</li>)}
                                            </ul>
                                        </div>
                                    )}

                                    <div className="border border-slate-100 rounded-2xl overflow-hidden text-sm">
                                        <div className="grid grid-cols-3 bg-slate-50 text-slate-500 font-semibold px-4 py-2">
                                            <span></span><span>Sekarang</span><span>Saran AI</span>
                                        </div>
                                        {NUTRI_FIELDS.map(({ key, label }) => {
                                            const cur = reviewResult.current[key] as number;
                                            const sug = reviewResult.suggested[key] as number;
                                            const changed = Math.abs(cur - sug) > 0.05;
                                            return (
                                                <div key={key} className="grid grid-cols-3 px-4 py-2.5 border-t border-slate-100">
                                                    <span className="text-slate-500">{label}</span>
                                                    <span className="font-semibold text-slate-800">{cur}</span>
                                                    <span className={`font-semibold ${changed ? 'text-violet-700' : 'text-slate-800'}`}>{sug}</span>
                                                </div>
                                            );
                                        })}
                                        {reviewResult.current.name !== reviewResult.suggested.name && (
                                            <div className="px-4 py-2.5 border-t border-slate-100 text-sm">
                                                <span className="text-slate-500">Nama disarankan: </span>
                                                <span className="font-semibold text-violet-700">{reviewResult.suggested.name}</span>
                                            </div>
                                        )}
                                    </div>

                                    {reviewResult.reasons.length > 0 && (
                                        <div>
                                            <p className="text-xs font-bold text-indigo-600 uppercase trcking-wider mb-1">Alasan</p>
                                            <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
                                                {reviewResult.reasons.map((t, i) => <li key={i}>{t}</li>)}
                                            </ul>
                                        </div>
                                    )}

                                    {reviewResult.suggestion_issues.length > 0 && (
                                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
                                            Saran AI belum lolos pemeriksaan otomatis ({reviewResult.suggestion_issues.join(' ')}). Sebaiknya periksa manual lewat Edit.
                                        </p>
                                    )}
                                    <p className="text-xs text-slate-400">AI hanya memberi estimasi. Periksa sebelum menyimpan.</p>
                                </>
                            )}
                        </div>

                        {reviewResult && !isReviewing && (
                            <div className="px-6 sm:px-8 py-4 border-t border-slate-100 shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <button onClick={closeReview} disabled={isApplying} className="py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50">
                                    Tutup
                                </button>
                                <button onClick={() => applyReview(false)} disabled={isApplying} className="py-2.5 rounded-xl font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors disabled:opacity-50">
                                    Verifikasi saja
                                </button>
                                {reviewResult.verdict === 'fix' && (
                                    <button onClick={() => applyReview(true)} disabled={isApplying || reviewResult.suggestion_issues.length > 0} className="py-2.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50">
                                        {isApplying ? 'Menyimpan...' : 'Terapkan saran'}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
                        <h3 className="text-lg font-bold text-slate-800">Hapus Makanan?</h3>
                        <p className="text-sm text-slate-500 mt-2">
                            <b>{deleteTarget.name}</b> akan dihapus permanen, beserta semua riwayat makanan yang terkait dengannya.
                        </p>
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">
                                Batal
                            </button>
                            <button onClick={confirmDelete} className="flex-1 py-2.5 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 transition-colors">
                                Ya, Hapus
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {detailTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDetailTarget(null)}>
                    <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-8 sadow-2xl relative" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => setDetailTarget(null)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>

                        <h2 className="text-xl font-bold text-slate-800 pr-10">{detailTarget.name}</h2>
                        <p className="text-sm text-slate-500 mt-1 mb-6">
                            {Math.round(Number(detailTarget.calories))} kcal per {detailTarget.serving_size_grams} gram
                            {detailTarget.is_featured && (
                                <span className="ml-2 text-[10px] rounded-xs font-bold px-1.5 py-0.5 bg-indigo-100 text-indigo-700">Featured</span>
                            )}
                        </p>

                        <div className="grid grid-cols-3 gap-3">
                            <div className="bg-green-50 border border-green-100 rounded-2xl p-4 text-center">
                                <p className="text-xs font-semibold text-green-700">Protein</p>
                                <p className="text-xl font-extrabold text-green-700 mt-1">{detailTarget.protein}g</p>
                            </div>
                            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center">
                                <p className="text-xs font-semibold text-blue-700">Karbohidrat</p>
                                <p className="text-xl font-extrabold text-blue-700 mt-1">{detailTarget.carbs}g</p>
                            </div>
                            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 text-center">
                                <p className="text-xs font-semibold text-red-700">Lemak</p>
                                <p className="text-xl font-extrabold text-red-700 mt-1">{detailTarget.fat}g</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 mt-6">
                            <button onClick={() => setDetailTarget(null)} className="py-2.5 rounded-xl font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
                                Tutup
                            </button>
                            <button onClick={() => openReview(detailTarget)} className="py-2.5 rounded-xl font-bold text-violet-700 bg-violet-100 hover:bg-violet-200 transition-colors">
                                Tinjau AI
                            </button>
                            <button onClick={() => {
                                const food = detailTarget;
                                setDetailTarget(null);
                                openEditForm(food);
                            }} className="py-2.5 rounded-xl font-bold text-indigo-700 bg-indigo-100 hover:bg-indigo-200 transition-colors">
                                Edit
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}