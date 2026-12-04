'use client';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { TableSkeleton } from '@/components/Skeleton';

interface Exercise {
    id: number;
    name: string;
    category: string;
    video_id: string | null;
}

const CATEGORIES = [
    { value: 'chest', label: 'Dada' },
    { value: 'back', label: 'Punggung' },
    { value: 'shoulders', label: 'Bahu' },
    { value: 'arms', label: 'Lengan' },
    { value: 'legs', label: 'Kaki' },
    { value: 'glutes', label: 'Bokong' },
    { value: 'core', label: 'Core' },
    { value: 'cardio', label: 'Kardio' },
];

const categoryLabel = (value: string) => CATEGORIES.find((c) => c.value === value)?.label || value;

const categoryColor: Record<string, string> = {
    chest: 'bg-red-50 text-red-700 border-red-100',
    back: 'bg-blue-50 text-blue-700 border-blue-100',
    shoulders: 'bg-orange-50 text-orange-700 border-orange-100',
    arms: 'bg-pink-50 text-pink-700 border-pink-100',
    legs: 'bg-yellow-50 text-yellow-700 border-yellow-100',
    glutes: 'bg-purple-50 text-purple-700 border-rose-100',
    core: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100',
    cardio: 'bg-violet-50 text-violet-700 border-violet-100',
};

const emptyForm = { name: '', category: 'chest', video_id: '' };

const extractVideoId = (input: string) => {
    const value = input.trim();
    if (!value) return '';
    const match = value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    return match ? match[1] : value;
};

export default function AdminExercises() {
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [nextUrl, setNextUrl] = useState<string | null>(null);
    const [prevUrl, setPrevUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [formData, setFormData] = useState(emptyForm);
    const [isSaving, setIsSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);

    const fetchExercises = async (url?: string) => {
        setIsLoading(true);
        try {
            let targetUrl = url;
            if (!targetUrl) {
                const params = new URLSearchParams();
                if (search.trim()) params.append('search', search.trim());
                if (categoryFilter !== 'all') params.append('category', categoryFilter);
                const qs = params.toString();
                targetUrl = qs ? `tracker/exercise/?${qs}` : 'tracker/exercise/';
            }
            const res = await api.get(targetUrl);
            const list = res.data.results || res.data || [];
            setExercises(list);
            setTotalCount(res.data.count ?? list.length);
            setNextUrl(res.data.next || null);
            setPrevUrl(res.data.previous || null);
        } catch (err) {
            console.error(err);
            toast.error('Gagal memuat daftar latihan');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchExercises();
        }, 300);
        return () => clearTimeout(timer);
    }, [search, categoryFilter]);

    const openAddForm = () => {
        setEditingId(null);
        setFormData(emptyForm);
        setShowForm(true);
    };

    const openEditForm = (ex: Exercise) => {
        setEditingId(ex.id);
        setFormData({ name: ex.name, category: ex.category, video_id: ex.video_id || '' });
        setShowForm(true);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        const payload = {
            name: formData.name.trim(),
            category: formData.category,
            video_id: extractVideoId(formData.video_id) || null,
        };

        try {
            if (editingId) {
                await api.patch(`tracker/exercise/${editingId}/`, payload);
                toast.success('Latihan berhasil diperbarui');
            } else {
                await api.post('tracker/exercise/', payload);
                toast.success('Latihan berhasil ditambahkan');
            }
            setShowForm(false);
            fetchExercises();
        } catch (err: any) {
            console.error(err.response?.data || err.message);
            toast.error('Gagal menyimpan latihan, Periksa kembali data');
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await api.delete(`tracker/exercise/${deleteTarget.id}/`);
            toast.success('Latihan berhasil dihapus');
            setExercises((prev) => prev.filter((x) => x.id !== deleteTarget.id));
            setTotalCount((c) => Math.max(0, c - 1));
        } catch (err) {
            console.error(err);
            toast.error('Gagal menghapus latihan');
        } finally {
            setDeleteTarget(null);
        }
    };

    const filterOptions = [{ value: 'all', label: 'Semua' }, ...CATEGORIES];

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Kelola Latihan</h2>
                    <p className="text-sm text-slate-500 mt-1">{totalCount} latihan terdaftar</p>
                </div>
                <button onClick={openAddForm} className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors">+ Tambah Latihan</button>
            </div>

            <div className="flex flex-col gap-3 mb-6">
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama latihan..." className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-black outline-none focus:ring-2 focus:ring-indigo-500" />
                <div className="flex bg-white border border-slate-200 rounded-xl p-1 text-xs font-semibold overflow-x-auto self-start max-w-full">
                    {filterOptions.map((f) => (
                        <button key={f.value} type="button" onClick={() => setCategoryFilter(f.value)} className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${categoryFilter === f.value ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-700'}`}>{f.label}</button>
                    ))}
                </div>
            </div>

            {isLoading ? <TableSkeleton rows={6} cols={6} /> : (
                <>
                   <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-slate-500 text-left">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Nama</th>
                                        <th className="px-4 py-3 font-semibold">Kategori</th>
                                        <th className="px-4 py-3 font-semibold">Video</th>
                                        <th className="px-4 py-3 font-semibold text-center">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {exercises.map((ex) => (
                                        <tr key={ex.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-slate-800">{ex.name}</td>
                                            <td className="px-4 py-3">
                                                <span className={`text-xs font-semibold px-2 py-1 rounded-lg border ${categoryColor[ex.category] || 'bg-slate-50 text-slate-600 border-slate-100'}`}>
                                                    {categoryLabel(ex.category)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                {ex.video_id ? (
                                                    <a href={`https://www.youtube.com/watch?v=${ex.video_id}`} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-800 text-xs font-semibold">Lihat Video</a>
                                                ) : (
                                                    <span className="text-xs text-slate-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <button
                                                type="button"
                                                onClick={() => openEditForm(ex)}
                                                title="Edit"
                                                aria-label={`Edit ${ex.name}`}
                                                className="p-2 rounded-lg text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 transition-colors"
                                                >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                                </button>
                                                <button
                                                type="button"
                                                onClick={() => setDeleteTarget(ex)}
                                                title="Hapus"
                                                aria-label={`Hapus ${ex.name}`}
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
                                    {exercises.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                                                Tidak ada latihan ditemukan
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>  
                </>    
            )}

            {!isLoading && (nextUrl || prevUrl) && (
                <div className="felx justify-center items-center gap-4 mt-8 mb-6">
                    <button
                        onClick={() => prevUrl && fetchExercises(prevUrl)}
                        disabled={!prevUrl || isLoading}
                        className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                    >
                        Sebelumnya
                    </button>
                    <button
                        onClick={() => nextUrl && fetchExercises(nextUrl)}
                        disabled={!nextUrl || isLoading}
                        className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opcity-50 transition-colors"
                    >
                        Selanjutnya
                    </button>
                </div>
            )}

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                        <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>

                        <h2 className="text-xl font-bold text-slate-800 mb-6">
                            {editingId ? 'Edit Latihan' : 'Tambah Latihan'}
                        </h2>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">Nama Latihan</label>
                                <input type="text" name="name" value={formData.name} onChange={handleChange} maxLength={100} placeholder='Bench Press' className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">Kategori</label>
                                <select name="category" value={formData.category} onChange={handleChange} className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                                    {CATEGORIES.map((c) => (
                                        <option key={c.value} value={c.value}>{c.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Video Youtube <span className="font-normal text-slate-400">(opsional)</span>
                                </label>
                                <input type="text" name="video_id" value={formData.video_id} onChange={handleChange} placeholder="Tempel link atau ID video" className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" />
                                <p className="text-xs text-slate-400 mt-1">Link lengkap akan akan otomatis diubah menjadi ID video.</p>
                            </div>

                            <button type="submit" disabled={isSaving} className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all disabled:opacity-70">
                                {isSaving ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blue-sm">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
                        <h3 className="text-lg font-bold text-slate-800">Hapus Latihan?</h3>
                        <p className="text-sm text-slate-500 mt-2">
                            <b>{deleteTarget.name}</b> akan dihapus permanen, beserta semua riwayat latihan pengguna yang memakainya.
                        </p>
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">
                                Hapus
                            </button>
                            <button onClick={confirmDelete} className="flex-1 py-2.5 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 transition-colors">
                                Ya, Hapus
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}