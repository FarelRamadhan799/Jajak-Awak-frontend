'use client';
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from 'next/link';
import { isAdmin, isTokenExpired } from '../../lib/auth';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('access');
        if (!token || isTokenExpired()) {
            localStorage.clear();
            window.location.replace('/login');
            return;
        }
        if (!isAdmin()) {
            window.location.replace('/');
            return;
        }
        setChecked(true);
    }, []);

    if (!checked) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    const navItems = [
        {href: '/admin', label: 'Dashboard'},
        {href: '/admin/foods', label: 'Makanan'},
        {href: '/admin/users', label: 'Pengguna'},
        {href: '/admin/exercises', label: 'Latihan'},
    ]

    return (
        <div className="min-h-dvh bg-slate-50 flex flex-col">
            <header className="bg-slate-900 text-white sticky top-0 z-20">
                <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-8">
                        <h1 className="text-lg font-bold flex items-center gap-2">
                            <span className="bg-indigo-600 px-2 py-1 rounded-lg text-xs">ADMIN</span>
                            Jajak Awak
                        </h1>
                        <nav className="hidden sm:flex gap-1">
                            {navItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`px-3 py-2 text-sm font-medium rounded-lg transtion-colors ${pathname === item.href ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                    <Link href="/" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Kembali ke App</Link>
                </div>

                <nav className="sm:hidden flex gap-1 px-4 pb-3 overflow-x-auto">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${pathname === item.href ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}`}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
            </header>
            <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
                {children}
            </main>
        </div>
    )
}