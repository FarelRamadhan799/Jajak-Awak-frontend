'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { Skeleton } from './Skeleton';

interface Food {
    id: number; name: string; serving_size_grams: number;
    calories: number; protein: number; carbs: number; fat: number; reason: string;
}
interface Workout {
    rest: boolean; message: string; week_sessions: number; week_target: number;
    focus?: string; focus_label?: string; scheme?: string;
    default_sets?: number; default_reps?: number; cardio_minutes?: number;
    exercises?: { id: number; name: string; video_id: string | null }[];
}
interface Data {
    needs_profile: boolean; goal?: string; caution?: string | null;
    remaining?: { calories: number; protein: number; carbs: number; fat: number };
    foods?: Food[]; workout?: Workout;
}

const mealByHour = () => {
    const h = new Date().getHours();
    return h < 11 ? 'sarapan' : h < 15 ? 'makan siang' : h < 18 ? 'cemilan' : 'makan malam';
};

export default function Recommendations({ onLogged }: { onLogged: () => void }) {
    const [data, setData] = useState<Data | null>(null);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState<number | null>(null);
    const [logTarget, setLogTarget] = useState<{ id: number; name: string } | null>(null);
    const [form, setForm] = useState({ sets: '3', reps: '10', weight_kg: '0', duration: '20' });
    const [isSavingWorkout, setIsSavingWorkout] = useState(false);

    const openLog = (e: { id: number; name: string }) => {
        const w = data?.workout;
        setForm({
            sets: String(w?.default_sets ?? 3),
            reps: String(w?.default_reps ?? 10),
            weight_kg: '0',
            duration: String(w?.cardio_minutes ?? 20),
        });
        setLogTarget(e);
    };

    const saveWorkout = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (!logTarget) return;
        const isCardio = data?.workout?.focus === 'cardio';
        setIsSavingWorkout(true);
        try {
            await api.post('tracker/workout-logs/', {
                exercise: logTarget.id,
                sets: isCardio ? 1 : parseInt(form.sets) || 1,
                reps: isCardio ? 0 : parseInt(form.reps) || 0,
                weight_kg: isCardio ? 0 : parseFloat(form.weight_kg) || 0,
                duration_minutes: isCardio ? parseInt(form.duration) || 0 : 0,
            });
            toast.success(`${logTarget.name} berhasil dicatat`);
            setLogTarget(null);
            onLogged();
            load();
        } catch (err: any) {
            console.error(err.response?.data || err.message);
            toast.error('Gagal mencatat latihan');
        } finally {
            setIsSavingWorkout(false);
        }
    };

    const load = async () => {
        try {
            const res = await api.get('tracker/recommendations/');
            setData(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const logFood = async (f: Food) => {
        setSavingId(f.id);
        try {
            await api.post('tracker/food-logs/', {
                food_item: f.id,
                amount_grams: f.serving_size_grams,
                meal_type: mealByHour(),
            });
            toast.success(`${f.name} berhasil dicatat`);
            onLogged();
            load();
        } catch {
            toast.error('Gagal mencatat makanan');
        } finally {
            setSavingId(null);
        }
    };

    if (loading) {
        return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8" aria-busy="true">
                <Skeleton className="h-72 rounded-3xl" />
                <Skeleton className="h-72 rounded-3xl" />
            </div>
        );
    }
    if (!data) return null;

    if (data.needs_profile) {
        return (
            <div className="mb-8 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-sm text-slate-600">Lengkapi profil untuk mendapat rekomendasi makanan dan latihan yang sesuai target Anda.</p>
                <Link href="/profile" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl whitespace-nowrap">Lengkapi Profil</Link>
            </div>
        );
    }

    const w = data.workout!;
    const rem = data.remaining!;

    return (
        <div className="mb-8 space-y-4">
            {data.caution && (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl p-4">{data.caution}</p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* makanan */}
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-sm">
                    <h2 className="text-xl font-bold text-slate-800">Rekomendasi Makanan</h2>
                    <p className="text-sm text-slate-500 mt-1 mb-5">
                        Sisa hari ini: <b className="text-slate-700">{Math.max(rem.calories, 0)} kcal</b>
                        {' · '}protein <b className="text-slate-700">{Math.max(rem.protein, 0)}g</b>
                    </p>

                    {data.foods!.length === 0 ? (
                        <p className="text-sm text-slate-400 bg-slate-50 rounded-2xl p-4 text-center">
                            {rem.calories <= 0 ? 'Target kalori hari ini sudah tercapai.' : 'Belum ada makanan yang cocok. Admin dapat menambah makanan umum.'}
                        </p>
                    ) : (
                        <ul className="space-y-3">
                            {data.foods!.map((f) => (
                                <li key={f.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-800 truncate">{f.name}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                {Math.round(f.calories)} kcal · {f.serving_size_grams}g · P {f.protein}g K {f.carbs}g L {f.fat}g
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={savingId === f.id}
                                            onClick={() => logFood(f)}
                                            className="shrink-0 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-lg disabled:opacity-50"
                                        >
                                            {savingId === f.id ? '...' : '+ Catat'}
                                        </button>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-2">{f.reason}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* latihan */}
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-sm">
                    <h2 className="text-xl font-bold text-slate-800">Rekomendasi Latihan</h2>
                    <p className="text-sm text-slate-500 mt-1 mb-5">
                        Minggu ini: <b className="text-slate-700">{w.week_sessions}</b> dari target {w.week_target} sesi
                    </p>

                    {w.rest ? (
                        <p className="text-sm text-slate-600 bg-emerald-50 border border-emerald-100 rounded-2xl p-4">{w.message}</p>
                    ) : (
                        <>
                            <div className="bg-violet-50 border border-violet-100 rounded-2xl p-4 mb-4">
                                <p className="text-xs font-semibold text-violet-700">Fokus hari ini</p>
                                <p className="text-2xl font-extrabold text-violet-700">{w.focus_label}</p>
                                <p className="text-sm text-violet-900/70 mt-1">{w.scheme}</p>
                                <p className="text-xs text-violet-900/50 mt-1">{w.message}</p>
                            </div>
                            {w.exercises!.length === 0 ? (
                                <p className="text-sm text-slate-400">Belum ada latihan {w.focus_label?.toLowerCase()} di daftar. Admin dapat menambahkannya.</p>
                            ) : (
                                <ul className="space-y-2">
                                    {w.exercises!.map((e) => (
                                        <li key={e.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                                            <div className="min-w-0">
                                                <span className="text-sm font-semibold text-slate-800 block truncate">{e.name}</span>
                                                {e.video_id && (
                                                    <a href={`https://www.youtube.com/watch?v=${e.video_id}`} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">Video</a>
                                                )}
                                            </div>
                                            <button type="button" onClick={() => openLog(e)} className="shrink-0 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-lg">
                                                + Catat
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <Link href="/workout" className="block mt-4 text-center py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors">
                                Catat Latihan
                            </Link>
                        </>
                    )}
                </div>
            </div>

            {logTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setLogTarget(null)}>
                    <div className="relative bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl" onClick={(ev) => ev.stopPropagation()}>
                        <button type="button" onClick={() => setLogTarget(null)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                        <h3 className="text-lg font-bold text-slate-800 pr-10">{logTarget.name}</h3>
                        <p className="text-xs text-slate-400 mb-5">Sesuaikan dengan latihan yang Anda lakukan.</p>

                        <form onSubmit={saveWorkout} className="space-y-4">
                            {w.focus === 'cardio' ? (
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">Durasi (menit)</label>
                                    <input type="number" min="1" value={form.duration} onChange={(ev) => setForm({...form, duration: ev.target.value})} className="w-full text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                </div>
                            ): (
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">Set</label>
                                        <input type="number" min="1" value={form.sets} onChange={(ev) => setForm({...form, sets: ev.target.value})} className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">Repetisi</label>
                                        <input type="number" min="1" value={form.reps} onChange={(ev) => setForm({...form, reps: ev.target.value})} className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">Beban (kg)</label>
                                        <input type="number" min="0" step="any" value={form.weight_kg} onChange={(ev) => setForm({...form, weight_kg: ev.target.value})} className="w-full p-3 border text-black border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" required />
                                    </div>
                                </div>
                            )}

                            <button type="submit" disabled={isSavingWorkout} className="w-full p-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all disabled:opacity-70">
                                {isSavingWorkout ? 'Menyimpan' : 'Simpan Latihan'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <p className="text-xs text-slate-400">Rekomendasi bersifat umum, bukan saran medis.</p>
        </div>
    );
}