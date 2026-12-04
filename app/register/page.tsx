'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '../../lib/api';

export default function SignUpPage() {
    const router = useRouter();
    
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        const registerPromise = api.post('auth/register/', formData);

        toast.promise(registerPromise, {
            loading: 'Membuat akun Anda...',
            success: 'Akun berhasil dibuat! Mengarahkan ke halaman login...',
            error: 'Gagal membuat akun. Email atau Username sudah digunakan.',
        }, {
            error: {
                style: { background: '#ef4444', color: '#fff' },
                iconTheme: { primary: '#fff', secondary: '#ef4444' }
            }
        });

        try {
            await registerPromise;
            setTimeout(() => {
                router.push('/login');
            }, 1500);
        } catch (error:any) {
            console.error("Gagal mendaftar: ", error.response?.data);

            if (error.respone?.data) {
                const errorData = error.response.data;
                const firstErrorKey = Object.keys(errorData)[0];
                const errorMessage = errorData[firstErrorKey][0];

                toast.error(`${firstErrorKey}: ${errorMessage}`, { id: 'register-error' });
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 w-full max-w-md">
                {/* header */}
                <div className="text-center mb-8">
                    <img
                        src="/logo.png"
                        alt="Logo Jajak Awak"
                        className="w-24 h-20 object-contain mx-auto mb-3 mix-blend-multiply"
                    />
                    <h1 className="text-2xl font-bold text-slate-800">Buat Akun Baru</h1>
                    <p className="text-sm text-slate-500 mt-1">Mulai pantau nutrisi dan capai target Anda</p>
                </div>

                {/* input field */}
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
                        <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="example@gmail.com" required className="w-full p-3 text-slate-900 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition=all" />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Password</label>
                        <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Buat password" required minLength={6} className="w-full p-3 text-slate-900 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition=all" />
                    </div>

                </div>

                <button type="submit" disabled={isLoading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl mt-8 transition-colors disabled:opacity-50 flex justify-center gap">
                    {isLoading ? (
                        <>
                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12px" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">Memproses</path></svg>
                        </>
                    ) : 'Daftar Sekarang'}
                </button>

                <p className="text-center mt-6 text-sm text-slate-500">
                    Sudah memiliki akun? {''}
                    <button type="button" onClick={() => router.push('/login')} className="text-blue-600 font-bold hover:underliine">
                        Masuk di sini
                    </button>
                </p>
            </form>
        </div>
    );
}