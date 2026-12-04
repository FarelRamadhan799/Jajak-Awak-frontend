'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../../lib/api';
import { Skeleton } from '@/components/Skeleton';

interface AdminUser {
    id: number;
    email: string;
    is_active: boolean;
    is_staff: boolean;
    date_joined: string;
    profile: { name?: string; weight?: string | null; height?: string | null; birthdate?: string | null } | null;

}

interface FoodItem {
    id: number;
    name: string;
    calories: string;
    serving_size_grams: string;
    is_featured: boolean;
}

export default function AdminOverview() {
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [totalUsers, setTotalUsers] = useState(0);
    const [totalFoods, setTotalFoods] = useState(0);
    const [totalExercises, setTotalExercises] = useState(0)
    const [featuredFoods, setFeaturedFoods] = useState<FoodItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [usersRes, foodStatsRes, exercisesRes] = await Promise.all([
                    api.get('auth/admin/users/'),
                    api.get('tracker/foods/stats'),
                    api.get('tracker/exercise/'),
                ]);
                setUsers(usersRes.data.results || usersRes.data || []);
                setTotalUsers(usersRes.data.count ?? (usersRes.data.results?.length || usersRes.data?.length || 0));

                setTotalFoods(foodStatsRes.data.all ?? 0);
                setFeaturedFoods(foodStatsRes.data.featured_items || []);
                setTotalExercises(
                    exercisesRes.data.count ??
                    (Array.isArray(exercisesRes.data) ? exercisesRes.data.length : exercisesRes.data.results?.length ?? 0)
                );
            } catch (err) {
                console.error("Gagal memuat statistik: ", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (isLoading) {
        return (
            <div className="space-y-8" aria-busy="true">
                <Skeleton className="h-8 w-40" />
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Skeleton className="h-64 rounded-2xl" />
                    <Skeleton className="h-64 rounded-2xl" />
                </div>
            </div>
        );
    }

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const isProfilComplete = (u: AdminUser) =>
        !!(u.profile?.weight && u.profile?.height && u.profile?.birthdate);

    const newThisWeek = users.filter((u) => new Date(u.date_joined) >= weekAgo).length;
    const incompleteProfiles = users.filter((u) => !isProfilComplete(u)).length;
    const inactiveUsers = users.filter((u) => !u.is_active).length;
    const staffCount = users.filter((u) => u.is_staff).length;
    const recentUsers = [...users]
        .sort((a, b) => new Date(b.date_joined).getTime() - new Date(a.date_joined).getTime())
        .slice(0, 5);

    const cards = [
        { label: 'Total Pengguna', value: users.length, color: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
        { label: 'Pengguna Baru (7 hari)', value: newThisWeek, color: 'bg-sky-50 text-sky-700 border-sky-100' },
        { label: 'Profil Belum Lengkap', value: incompleteProfiles, color: 'bg-amber-50 text-amber-700 border-amber-100' },
        { label: 'Akun Nonaktif', value: inactiveUsers, color: 'bg-red-50 text-red-700 border-red-100' },
        { label: 'Total Makanan', value: totalFoods, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
        { label: 'Total latihan', value: totalExercises, color: 'bg-violet-50 text-violet-700 border-violet-100' },
    ];

    const formatDate = (iso: string) =>
        new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-bold text-slate-800">Ringkasan</h2>
                <p className="text-sm text-slate-500 mt-1">{staffCount} admin aktif mengelola aplikasi ini</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {cards.map((card) => (
                    <div key={card.label} className={`p-6 rounded-2xl border ${card.color}`}>
                        <p className="text-sm font-semibold opacity-70">{card.label}</p>
                        <p className="text-4xl font-extrabold mt-2">{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-800">Pengguna Terbaru</h3>
                        <Link href="/admin/users" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">Lihat Semua</Link>
                    </div>
                    {recentUsers.length === 0 ? (
                        <p className="text-sm text-slate-400 py-6 text-center">Belum ada pengguna.</p>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {recentUsers.map((u) => (
                                <li key={u.id} className="py-3 flex item-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-slate-800 truncate">{u.profile?.name || '(belum ada nama)'}</p>
                                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                                    </div>
                                    <span className="text-xs text-slate-400 whitespace-nowrap">{formatDate(u.date_joined)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-800">Makanan Featured</h3>
                        <Link href="/admin/foods" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">Kelola</Link>
                    </div>
                    {featuredFoods.length === 0 ? (
                        <p className="text-sm text-slate-400 py-6 text-center">Belum ada makanan featured.</p>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {featuredFoods.slice(0, 5).map((f) => (
                                <li key={f.id} className="py-3 flex items-center justify-between gap-3">
                                    <p className="text-sm font-semibold text-slate-800 truncate">{f.name}</p>
                                    <span className="text-xs text-slate-500 whitespace-nowrap">{Math.round(Number(f.calories))} kcal / {f.serving_size_grams}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                    {href: '/admin/foods', title: 'Kelola Makanan', desc: 'Tambah, edit, dan tandai makanan fatured'},
                    {href: '/admin/users', title: 'Kelola Pengguna', desc: 'Aktifkan atau nonaktifkan akun'},
                    {href: '/admin/exercises', title: 'Kelola Latihan', desc: 'Atur daftar latihan fitness'},
                ].map((item) => (
                    <Link key={item.href} href={item.href} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all">
                        <h4 className="font-bold text-slate-800">{item.title}</h4>
                        <p className="text-sm text-slate-500 mt-1">{item.desc}</p>
                    </Link>
                ))}
            </div>
       </div>
    );
}