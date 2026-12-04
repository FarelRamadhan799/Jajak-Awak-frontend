'use client';
import { useEffect, useState } from 'react';
import LandingPage from '@/components/LandingPage';
import Dashboard from '@/components/Dashboard';

export default function HomePage() {
  const [status, setStatus] = useState<'checking' | 'guest' | 'auth'>('checking');

  useEffect(() => {
    const token = localStorage.getItem('access');
    setStatus(token ? 'auth' : 'guest');
  }, []);

  if (status === 'checking') {
    return <div className="min-h-screen bg-slate-50" />;
  }

  return status === 'auth' ? <Dashboard /> : <LandingPage />;
}