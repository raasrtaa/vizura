import { Inter } from 'next/font/google';
import './globals.css';
import Sidebar from '../components/Sidebar'; // Pastikan path ini benar!
import { DashboardProvider } from '../context/DashboardContext'; // 1. Impor Provider
import AiChat from '../components/AiChat';

// Menginisialisasi font Inter dari Google Fonts
const inter = Inter({ 
  subsets: ['latin'],
  display: 'swap',
});

export const metadata = {
  title: 'Vizura Dashboard',
  description: 'Sistem Manajemen dan Analitik Bisnis',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body 
        className={`${inter.className} antialiased flex min-h-screen bg-[#F4F4F8]`}
        suppressHydrationWarning
      >
        {/* 2. Bungkus aplikasi dengan Provider agar data bisa diakses oleh AiChat */}
        <DashboardProvider>
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1">{children}</main>
          </div>
          <AiChat />
        </DashboardProvider>
      </body>
    </html>
  );
}