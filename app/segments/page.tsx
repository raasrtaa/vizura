'use client';
import { useState, useMemo, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import {
  ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis,
  Tooltip
} from 'recharts';
import { Users, Crown, Heart, AlertCircle } from 'lucide-react';
import { Order, toAmount, toTime, fetchOrders } from '../../data/orderUtils';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';

type SegmentKey = 'Sultan' | 'Loyal' | 'Potensial' | 'At-Risk';

interface CustomerDataPoint {
  name: string;
  x: number;
  y: number;
  z: number;
  totalSpend: number;
  segment: SegmentKey;
}

const colorMap: Record<SegmentKey, string> = {
  Sultan:    '#1D4231',
  Loyal:     '#6F9955',
  Potensial: '#B9CF7A',
  'At-Risk': '#B93838',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as CustomerDataPoint;
  const rows = [
    ['Segmen', d.segment],
    ['Total belanja', `Rp ${d.totalSpend.toLocaleString('id-ID')}`],
    ['Frekuensi', `${d.z / 80}x transaksi`],
  ];
  return (
    <div className="bg-white p-3 rounded-xl shadow-xl border border-[#E6EBE3] min-w-[190px]">
      <p className="text-sm font-semibold text-[#16291D] mb-2 pb-2 border-b border-[#E6EBE3]">{d.name}</p>
      {rows.map(([k, v]) => (
        <p key={k} className="text-xs flex justify-between gap-4 text-[#6B7A6E]">
          {k} <span className="font-medium text-[#16291D]">{v}</span>
        </p>
      ))}
    </div>
  );
};

export default function CustomerSegmentsPage() {
  const [isMounted, setIsMounted] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
    fetchOrders().then(setOrders).catch(console.error);
  }, []);

  const { segments, summary } = useMemo(() => {
    const customerMap: Record<string, { totalSpend: number; lastOrder: number; frequency: number }> = {};

    orders.forEach(o => {
      if (o.status !== 'Selesai' && o.status !== 'Dikirim') return;
      const amount = toAmount(o.total);
      const orderDate = toTime(o.date);
      if (!customerMap[o.customer]) customerMap[o.customer] = { totalSpend: 0, lastOrder: 0, frequency: 0 };
      customerMap[o.customer].totalSpend += amount;
      customerMap[o.customer].frequency += 1;
      customerMap[o.customer].lastOrder = Math.max(customerMap[o.customer].lastOrder, orderDate);
    });

    const cnt: Record<SegmentKey, number> = { Sultan: 0, Loyal: 0, Potensial: 0, 'At-Risk': 0 };
    const segPoints: Record<SegmentKey, CustomerDataPoint[]> = { Sultan: [], Loyal: [], Potensial: [], 'At-Risk': [] };

    const values = Object.values(customerMap);
    if (values.length === 0) return { segments: segPoints, summary: cnt };

    const logs = values.map(v => Math.log10(v.totalSpend || 1));
    const minLog = Math.min(...logs);
    const logRange = Math.max(...logs) - minLog || 1;
    const minDate = Math.min(...values.map(v => v.lastOrder));
    const maxDate = Math.max(...values.map(v => v.lastOrder));
    const dateRange = maxDate - minDate || 1;

    Object.entries(customerMap).forEach(([name, data]) => {
      const r = Math.max(2, Math.min(98, ((data.lastOrder - minDate) / dateRange) * 100));
      const m = Math.max(2, Math.min(98, ((Math.log10(data.totalSpend || 1) - minLog) / logRange) * 100));

      // Batasnya sama dengan garis kuadran di grafik
      let seg: SegmentKey = 'At-Risk';
      if (r >= 50 && m >= 50) seg = 'Sultan';
      else if (m >= 50) seg = 'Loyal';
      else if (r >= 50) seg = 'Potensial';

      cnt[seg]++;
      segPoints[seg].push({ name, segment: seg, x: r, y: m, z: Math.max(80, data.frequency * 80), totalSpend: data.totalSpend });
    });

    return { segments: segPoints, summary: cnt };
  }, [orders]);

  if (!isMounted) return null;

  const segmentCards: { title: SegmentKey; icon: React.ReactNode; desc: string }[] = [
    { title: 'Sultan', icon: <Crown size={16} />, desc: 'VIP, belanja tinggi' },
    { title: 'Loyal', icon: <Heart size={16} />, desc: 'Belanja tinggi, sudah lama' },
    { title: 'Potensial', icon: <Users size={16} />, desc: 'Baru belanja, nilai kecil' },
    { title: 'At-Risk', icon: <AlertCircle size={16} />, desc: 'Perlu promo win-back' },
  ];

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />
      <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Segmen pelanggan</h1>
          <p className="text-sm text-[#6B7A6E]">Analisis RFM dari {orders.length} pesanan</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {segmentCards.map(s => (
            <div key={s.title} className={`${card} p-4`}>
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${s.title === 'At-Risk' ? 'bg-[#FBE9E9] text-[#B93838]' : 'bg-[#DFF0DD] text-[#25503D]'}`}>{s.icon}</div>
                <p className="text-sm font-medium text-[#6B7A6E]">{s.title}</p>
              </div>
              <p className="text-3xl font-semibold text-[#16291D] tabular-nums mt-2">{summary[s.title]}</p>
              <p className="text-xs text-[#6B7A6E]">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className={`${card} p-4 md:p-5`}>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <div>
              <h3 className="font-semibold text-[#16291D]">Peta loyalitas (RFM)</h3>
              <p className="text-xs text-[#6B7A6E]">Ukuran titik menunjukkan frekuensi belanja</p>
            </div>
            <div className="flex flex-wrap gap-4">
              {(Object.keys(colorMap) as SegmentKey[]).map(seg => (
                <span key={seg} className="flex items-center gap-1.5 text-xs text-[#16291D]">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: colorMap[seg] }} /> {seg}
                </span>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <span className="text-xs text-[#6B7A6E] self-center whitespace-nowrap" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
              Total belanja →
            </span>
            <div className="flex-1 min-w-0">
              <div className="relative h-[300px] md:h-[380px] rounded-xl border border-[#E6EBE3]">
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute left-1/2 top-0 bottom-0 border-l border-dashed border-[#C5D1B5]" />
                  <div className="absolute top-1/2 left-0 right-0 border-t border-dashed border-[#C5D1B5]" />
                  <span className="absolute top-2 left-3 text-xs text-[#6B7A6E]">Loyal</span>
                  <span className="absolute top-2 right-3 text-xs text-[#6B7A6E]">Sultan</span>
                  <span className="absolute bottom-2 left-3 text-xs text-[#6B7A6E]">At-Risk</span>
                  <span className="absolute bottom-2 right-3 text-xs text-[#6B7A6E]">Potensial</span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                    <XAxis type="number" dataKey="x" domain={[-5, 105]} hide />
                    <YAxis type="number" dataKey="y" domain={[-5, 105]} hide />
                    <ZAxis type="number" dataKey="z" range={[30, 300]} />
                    <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#C5D1B5' }} />
                    {(Object.keys(colorMap) as SegmentKey[]).map(seg => (
                      <Scatter key={seg} name={seg} data={segments[seg]} fill={colorMap[seg]} opacity={0.85} />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-[#6B7A6E] text-center mt-2">Transaksi lama → baru</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}