'use client';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../../lib/api';
import { getDecodedToken } from '@/lib/auth';
import { Span } from 'next/dist/trace';
import { TableSkeleton } from '@/components/Skeleton';

interface AdminUser {
    id: number;
    email: string;
    username: string;
    is_active: boolean;
    is_staff: boolean;
    date_joined: string;
    profile: {
        name?: string;
        weight?: string | null;
        height?: string | null;
        birthdate?: string | null;
        age?: number | null;
        gender?: string | null;
        activity_level?: string;
        goal?: string;
        target_calories?: number;
        target_protein?: number;
        target_carbs?: number;
        target_fat?: number;
    } | null;
}

const GENDER_LABEL: Record<string, string> = { M: 'Laki-laki', F: 'Perempuan' };
const ACTIVITY_LABEL: Record<string, string> = {
    sedentary: 'Jarang beraktivitas',
    light: 'Aktivitas ringan',
    moderate: 'Aktivitas sedang',
    active: 'Aktivitas berat',
};
const GOAL_LABEL: Record<string, string> = {
    fat_loss: 'Penurunan lemak',
    slow_cut: 'Cutting Ringan',
    recomp: 'Body Recomposition',
    maintenance: 'Mempertahankan berat badan',
    lean_bulk: 'Lean Bulk',
    muscle_gain: 'Menambah massa otot',
    weight_gain: 'Menambah berat badan'
};

const calcBMI = (weight?: string | null, height?: string | null) => {
    const w = parseFloat(weight || '');
    const h = parseFloat(height || '') / 100;
    if (!w || !h) return null;
    const bmi = w / (h * h);
    const label = bmi < 18.5 ? 'Kurus' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Kelebihan berat badan' : 'Obesitas';
    return { value: bmi.toFixed(1), label };
};

type Field = 'is_active' | 'is_staff';

export default function AdminUsers() {
    const [users, setUsers] = useState <AdminUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'all' | 'active' | 'inactive' | 'staff'>('all');
    const [pending, setPending] = useState<{ user: AdminUser; field: Field } | null>(null);
    const [currentUserId, setCurrentUserId] = useState<number | null>(null);
    const [detailUser, setDetailUser] = useState<AdminUser | null>(null);

    useEffect(() => {
        setCurrentUserId(getDecodedToken()?.user_id ?? null);
    }, []);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('auth/admin/users/');
            setUsers(res.data.results || res.data || []);
        } catch (err) {
            console.error(err);
            toast.error('Gagal memuat daftar pengguna');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const applyChange = async () => {
        if (!pending) return;
        const { user, field } = pending;
        try {
            await api.patch(`auth/admin/users/${user.id}/`, { [field]: !user[field] });
            setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, [field]: !u[field] } : u)));
            toast.success('Perubahan berhasil disimpan');
        } catch (err: any) {
            console.error(err.response?.data || err.message);
            const detail = err.response?.data;
            toast.error(Array.isArray(detail) ? detail[0] : 'Gagal menyimpan perubahan');
        } finally {
            setPending(null);
        }
    };

    const isProfileComplete = (u: AdminUser) =>
        !!(u.profile?.weight && u.profile?.height && u.profile?.birthdate);

    const filteredUsers = users.filter((u) => {
        const q = search.toLowerCase();
        const matchSearch =
            u.email.toLowerCase().includes(q) || (u.profile?.name || '').toLowerCase().includes(q);
        const matchFilter =
            filter === 'all' ||
            (filter === 'active' && u.is_active) ||
            (filter === 'inactive' && !u.is_active) ||
            (filter === 'staff' && u.is_staff);
        return matchSearch && matchFilter;
    });

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

    const Switch = ({ on, onClick, disabled }: { on: boolean, onClick: () => void; disabled?: boolean }) => (
        <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick} className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-200 ${on ? 'bg-indigo-600' : 'bg-slate-200'} ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${on ? 'translate-x-4' : 'translate-x-0'}`}></span>
        </button>
    );

    const filters = [
        { key: 'all', label: 'Semua' },
        { key: 'active', label: 'Aktif' },
        { key: 'inactive', label: 'Nonaktif' },
        { key: 'staff', label: 'Admin' },
    ] as const;

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Kelola Pengguna</h2>
                    <p className="text-sm text-slate-500 mt-1">{users.length} pengguna terdaftar</p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari email atau nama..." className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-black outline-none focus:ring-2 focus:ring-indigo-500" />
                <div className="flex bg-white border border-slate-200 rounded-xl p-1 text-xs font-semibold">
                    {filters.map((f) => (
                        <button key={f.key} type="button" onClick={() => setFilter(f.key)} className={`px-3 py-1.5 rounded-lg transition-colors flex-1 sm:flex-none ${filter === f.key ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-700'}`}>
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {isLoading ? <TableSkeleton rows={6} cols={5} /> : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 text-slate-500 text-left">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Pengguna</th>
                                    <th className="px-4 py-3 font-semibold">Terdaftar</th>
                                    <th className="px-4 py-3 font-semibold">Profil</th>
                                    <th className="px-4 py-3 font-semibold text-center">Aktif</th>
                                    <th className="px-4 py-3 font-semibold text-center">Admin</th>
                                    <th className="px-4 py-3 font-semibold text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredUsers.map((u) => {
                                    const isSelf = u.id === currentUserId;
                                    return (
                                        <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-slate-800">
                                                    {u.profile?.name || '(belum ada nama)'}
                                                    {isSelf && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded">Anda</span>}
                                                </p>
                                                <p className="text-xs text-slate-500">{u.email}</p>
                                            </td>
                                            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(u.date_joined)}</td>
                                            <td className="px-4 py-3">
                                                {isProfileComplete(u) ? (
                                                    <span className="text-xs font-semibold px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100">Lengkap</span>
                                                ) : (
                                                    <span className="text-xs font-semibold px-2 py-1 bg-amber-50 text-amber-700 rounded-lg border border-amber-100">Belum lengkap</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <Switch on={u.is_active} disabled={isSelf} onClick={() => setPending({ user: u, field: 'is_active' })} />
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <Switch on={u.is_staff} disabled={isSelf} onClick={() => setPending({ user: u, field: 'is_staff' })} />
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button type="button" onClick={() => setDetailUser(u)} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white transition-colors">
                                                    Detail
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filteredUsers.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                                            Tidak ada pengguna ditemukan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {pending && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
                        <h3 className="text-lg font-bold text-slate-800">
                            {pending.field === 'is_active'
                                ? pending.user.is_active ? 'Nonaktifkan akun?' : 'Aktifkan akun?'
                                : pending.user.is_staff ? 'Cabut akses admin?' : 'Jadikan admin?'}
                        </h3>
                        <p className="text-sm text-slate-500 mt-2">
                            <b>{pending.user.email}</b>{' '}
                            {pending.field === 'is_active'
                                ? pending.user.is_active
                                    ? 'tidak akan bisa login sampai diaktifkan kembali.'
                                    : 'akan bisa login kembali.'
                                : pending.user.is_staff
                                    ? 'tidak lagi bisa mengakses dashboard admin.'
                                    : 'akan mendapat akses penuh ke dashboard admin, termasuk mengelola pengguna lain.'}
                        </p>
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setPending(null)} className="flex-1 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">
                                Batal
                            </button>
                            <button onClick={applyChange} className="flex-1 py-2.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors">
                                Ya, Lanjut
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {detailUser && (() => {
                const p = detailUser.profile;
                const bmi = calcBMI(p?.weight, p?.height);
                const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
                    <div className="flex items-start justify-between gap-4 py-2.5">
                        <span className="text-slate-500 text-sm">{label}</span>
                        <span className="text-slate-800 text-sm font-semibold text-right">{value || '-'}</span>
                    </div>
                );

                return (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDetailUser(null)}>
                        <div className="relative bg-white rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
                            <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-slate-100 shrink-0">
                                <button type="button" onClick={() => setDetailUser(null)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                </button>
                                <h2 className="text-xl font-bold text-slate-800 pr-10">{p?.name || '(belum ada nama)'}</h2>
                                <p className="text-sm text-slate-500 mt-0.5">{detailUser.email}</p>
                                <div className="flex flex-wrap gap-2 mt-3">
                                    <span className={`text-xs font-semibold px-2 py-1 rounded-lg border ${detailUser.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                                        {detailUser.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                    {detailUser.is_staff && (
                                        <span className="text-xs font-semibold px-2 py-1 rounded-lg border bg-indigo text-indigo-700 border-indigo-100">Admin</span>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-5 space-y-5">
                                <div>
                                    <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">Akun</h3>
                                    <div className="divide-y divide-slate-100">
                                        <Row label="ID" value={detailUser.id} />
                                        <Row label="Terdaftar" value={formatDate(detailUser.date_joined)} />
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">Data Diri</h3>
                                    <div className="divide-y divide-slate-100">
                                        <Row label="Jenis kelamin" value={p?.gender ? GENDER_LABEL[p.gender] : null} />
                                        <Row label="Tanggal lahir" value={p?.birthdate ? formatDate(p.birthdate) : null} />
                                        <Row label="Umur" value={p?.age ? `${p.age} tahun` : null} />
                                        <Row label="Tinggi badan" value={p?.height ? `${parseFloat(p.height)} cm` : null} />
                                        <Row label="Berat badan" value={p?.weight ? `${parseFloat(p.weight)} kg` : null} />
                                        <Row label="BMI" value={bmi ? `${bmi.value} (${bmi.label})` : null} />
                                        <Row label="Aktivitas" value={p?.activity_level ? ACTIVITY_LABEL[p.activity_level] : null} />
                                        <Row label="Target" value={p?.goal ? GOAL_LABEL[p.goal] : null} />
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-2">Target Harian</h3>
                                    {isProfileComplete(detailUser) ? (
                                        <div className="space-y-2">
                                            <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-3 text-center">
                                                <p className="text-xs font-semibold text-indigo-700">Kalori</p>
                                                <p className="text-xl font-extrabold text-indigo-700">{p?.target_calories} kcal</p>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                <div className="bg-green-50 border border-green-100 rounded-2xl p-3 text-center">
                                                    <p className="text-xs font-semibold text-green-700">Protein</p>
                                                    <p className="font-extrabold text-green-700">{p?.target_protein}g</p>
                                                </div>
                                                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 text-center">
                                                    <p className="text-xs font-semibold text-blue-700">Karbo</p>
                                                    <p className="font-extrabold text-blue-700">{p?.target_carbs}g</p>
                                                </div>
                                                <div className="bg-red-50 border border-red-100 rounded-2xl p-3 text-center">
                                                    <p className="text-xs font-semibold text-red-700">Lemak</p>
                                                    <p className="font-extrabold text-red-700">{p?.target_fat}g</p>
                                                </div>
                                            </div>
                                        </div>
                                            
                                            
                                       
                                    ) : (
                                        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
                                            Profil belum lengkap
                                        </p>
                                    )}
                                </div>
                            </div>

                            
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}