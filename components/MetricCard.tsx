import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Outfit } from 'next/font/google';

const sans = Outfit({ subsets: ['latin'] });

interface MetricCardProps {
  title: string;
  value: string;
  trend: string;
  color?: 'blue' | 'red' | 'green' | 'yellow';
  icon: React.ReactNode;
}

export default function MetricCard({ title, value, trend, color = 'blue', icon }: MetricCardProps) {
  // Nama warna dipertahankan agar pemanggil lama tidak perlu diubah
  const colorClasses = {
    blue: 'bg-[#DFF0DD] text-[#25503D]',
    green: 'bg-[#C3DCA2] text-[#25503D]',
    yellow: 'bg-[#E6ECD0] text-[#586636]',
    red: 'bg-[#FBE9E9] text-[#B93838]',
  };
  const isUp = trend.startsWith('+');

  return (
    <div className={`${sans.className} bg-white p-4 rounded-2xl border border-[#E6EBE3] hover:border-[#7BA05A] transition-colors`}>
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${colorClasses[color]}`}>{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{title}</p>
      </div>
      <p className="text-2xl md:text-3xl font-semibold text-[#16291D] tabular-nums break-words mt-2 mb-1.5">{value}</p>
      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-lg ${isUp ? 'bg-[#DFF0DD] text-[#25503D]' : 'bg-[#FBE9E9] text-[#B93838]'}`}>
        {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />} {trend}
      </span>
    </div>
  );
}