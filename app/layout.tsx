import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from 'react-hot-toast';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Jajak Awak",
  description: "Aplikasi pencatat nutrisi, aktivitas fisik, dan pemindai makanan AI",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id">
      <body className="bg-slate-50 text-slate-800">
        {children}

        <Toaster
          position="bottom-center" toastOptions={{duration: 3000, style: { background: '#334155', color: '#fff', borderRadius: '12px', },
          error: {
            style: {
              background: '#ef4444', color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#ef4444',
            },
          },
            success: {
            style: {
              background: '#22c55e',
              color: '#fff',
              },
              iconTheme: {
                primary: '#fff',
                secondary: '#22c55e',
              },
          },
        }}>
          
          </Toaster>
      </body>
    </html>
  );
}
