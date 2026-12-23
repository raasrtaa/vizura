'use client';
import { useState, useEffect } from 'react';
import { Outfit, Instrument_Serif } from 'next/font/google';
import Navbar from '../components/Navbar';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from 'recharts';
import { ShoppingCart, Tag, Wallet, ShieldAlert, RefreshCw, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order, MONTHS, formatRp, toAmount, toTime, yearOf, monthOf, isSale, totalOf, fetchOrders } from '../data/orderUtils';

const sans = Outfit({ subsets: ['latin'] });
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic' });
const card = 'bg-white rounded-2xl border border-[#E6EBE3] p-4 md:p-5 min-w-0';
// Ganti dengan nama user yang login
const USER_NAME = 'Admin';

interface Trx { date: string; type: 'in' | 'out'; amount: number; status: string; raw_year: string; }

export default function DashboardPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Trx[]>([]);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [products, setProducts] = useState<{ name: string; stock: number; sales: number }[]>([]);
  const [error, setError] = useState('');
  const [showAlerts, setShowAlerts] = useState(false);

  const loadData = async () => {
    setIsSyncing(true);
    setError('');
    try {
      const [orderData, trx] = await Promise.all([fetchOrders(), supabase.from('transactions').select('*')]);
      if (trx.error) throw trx.error;
      setOrders(orderData);
      const productData = await fetch('/api/products', { cache: 'no-store' }).then(r => r.json());
      if (Array.isArray(productData)) setProducts(productData);
      setTransactions(trx.data as Trx[]);
    } catch (err) {
      console.error(err);
      setError('Data gagal dimuat. Coba sinkronisasi ulang.');
    }
    setIsSyncing(false);
  };

  useEffect(() => {
    setTimeout(() => { setIsMounted(true); loadData(); }, 0);
  }, []);

  if (!isMounted) return null;

  const years = Array.from(new Set(orders.map(o => yearOf(o.date)))).sort();
  const selected = year === 'Semua' || years.includes(year) ? year : years[years.length - 1] ?? 'Semua';
  const lowStock = products.filter(p => p.stock <= Math.max(30, Math.floor(p.sales * 0.05))).sort((a, b) => a.stock - b.stock);
  const periodOrders = orders.filter(o => selected === 'Semua' || yearOf(o.date) === selected);
  const periodTrx = transactions.filter(t => t.status === 'Berhasil' && (selected === 'Semua' || String(t.raw_year) === selected));
  const sales = periodOrders.filter(isSale);
  const salesValue = totalOf(sales);
  const sum = (list: Trx[], type: string) => list.filter(t => t.type === type).reduce((s, t) => s + Number(t.amount), 0);
  const income = sum(periodTrx, 'in');
  const expense = sum(periodTrx, 'out');
  const recent = [...periodOrders].sort((a, b) => toTime(b.date) - toTime(a.date)).slice(0, 6);
  const held = periodOrders.filter(o => o.status === 'Ditahan');

  const chart = (selected === 'Semua' ? years : MONTHS).map(name => {
    const list = periodTrx.filter(t => selected === 'Semua' ? String(t.raw_year) === name : monthOf(t.date) === name);
    return { name, Pemasukan: sum(list, 'in'), Pengeluaran: sum(list, 'out') };
  });

  const cityTotals: Record<string, number> = {};
  sales.forEach(o => { cityTotals[o.location] = (cityTotals[o.location] || 0) + toAmount(o.total); });
  const cities = Object.entries(cityTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />

      <header className="mx-3 md:mx-6 mt-3 rounded-3xl bg-[#0F2318] text-white px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg md:text-2xl font-light">
          Selamat datang, <span className={`${serif.className} text-2xl md:text-3xl`}>{USER_NAME}.</span>
        </h1>
        <button onClick={loadData} disabled={isSyncing} className="cursor-pointer flex items-center gap-2 text-sm bg-white/10 border border-white/20 px-4 py-2 rounded-xl disabled:opacity-60">
          <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} /> Sinkronisasi ulang
        </button>
      </header>

      <main className="mx-3 md:mx-6 mt-3 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-[#16291D]">Ringkasan eksekutif</h2>
          <select value={selected} onChange={e => setYear(e.target.value)} aria-label="Tahun" className="cursor-pointer text-sm border border-[#E6EBE3] rounded-xl px-3 py-2 text-[#25503D]">
            <option value="Semua">Semua tahun</option>
            {years.map(y => <option key={y} value={y}>Tahun {y}</option>)}
          </select>
        </div>
        {error && <p className="text-sm text-[#B93838] bg-[#FBE9E9] rounded-xl p-3">{error}</p>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat title="Total pesanan" value={periodOrders.length.toLocaleString('id-ID')} icon={<ShoppingCart size={16} />} />
          <Stat title="Nilai penjualan" value={formatRp(salesValue)} icon={<Tag size={16} />} />
          <Stat title="Rata-rata order" value={formatRp(sales.length ? salesValue / sales.length : 0)} icon={<Tag size={16} />} />
          <Stat title="Saldo kas" value={formatRp(income - expense)} icon={<Wallet size={16} />} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${card} lg:col-span-8`}>
            <h3 className="font-semibold text-[#16291D]">Arus kas</h3>
            <p className="text-xs text-[#6B7A6E] mb-3">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#25503D] mr-1.5" />Masuk {formatRp(income)}
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#A6C582] ml-4 mr-1.5" />Keluar {formatRp(expense)}
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={1}>
                <BarChart data={chart}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6B7A6E' }} />
                  <Tooltip cursor={{ fill: '#F4F7F2' }} formatter={((v: unknown) => formatRp(Number(v))) as never} />
                  <Bar dataKey="Pemasukan" fill="#25503D" maxBarSize={24} />
                  <Bar dataKey="Pengeluaran" fill="#A6C582" maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4">
            <button onClick={() => setShowAlerts(true)} disabled={!held.length} className="text-left bg-[#25503D] text-white rounded-2xl p-5 enabled:cursor-pointer">
              <p className="flex items-center gap-2 text-sm"><ShieldAlert size={16} /> Pesanan ditahan</p>
              <p className="text-4xl font-semibold mt-2">{held.length}</p>
              <p className="text-xs text-[#C5D1B5]">{held.length ? 'Klik untuk meninjau' : 'Tidak ada anomali'}</p>
            </button>
            <div className={`${card} grow`}>
              <h3 className="font-semibold text-[#16291D] mb-3">Kota teratas</h3>
              {cities.map(([city, value]) => (
                <div key={city} className="mb-2.5">
                  <div className="flex justify-between text-sm"><span>{city}</span><span className="text-[#6B7A6E]">{formatRp(value)}</span></div>
                  <div className="h-1.5 bg-[#EEF4EA] rounded-full"><div className="h-full bg-[#4C8458] rounded-full" style={{ width: `${value / cities[0][1] * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${card} lg:col-span-8 overflow-x-auto`}>
            <h3 className="font-semibold text-[#16291D] mb-2">Pesanan terbaru</h3>
            <table className="w-full min-w-[480px] text-sm text-left">
              <tbody>
                {recent.map(o => (
                  <tr key={o.id} className="border-t border-[#E6EBE3]">
                    <td className="py-2.5"><p className="font-medium text-[#16291D]">{o.customer}</p><p className="text-xs text-[#6B7A6E]">{o.id}, {o.date}</p></td>
                    <td className="py-2.5"><span className={`text-xs px-2.5 py-1 rounded-lg ${o.status === 'Ditahan' ? 'bg-[#FBE9E9] text-[#B93838]' : 'bg-[#EEF4EA] text-[#25503D]'}`}>{o.status}</span></td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{formatRp(toAmount(o.total))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={`${card} lg:col-span-4`}>
            <h3 className="font-semibold text-[#16291D] mb-2">Stok menipis ({lowStock.length})</h3>
            {lowStock.slice(0, 6).map(p => (
              <div key={p.name} className="flex justify-between gap-3 border-t border-[#E6EBE3] py-2.5 text-sm">
                <span className="truncate text-[#16291D]">{p.name}</span>
                <span className="shrink-0 font-semibold text-[#B93838]">{p.stock}</span>
              </div>
            ))}
            {!lowStock.length && <p className="text-sm text-[#6B7A6E]">Semua stok aman.</p>}
          </div>
        </div>
      </main>

      {showAlerts && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#0F2318]/40" onClick={() => setShowAlerts(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-5 flex flex-col gap-3" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-[#16291D]">Pesanan ditahan</h2>
              <button onClick={() => setShowAlerts(false)} aria-label="Tutup" className="cursor-pointer p-2"><X size={18} /></button>
            </div>
            {held.map(o => (
              <div key={o.id} className="border border-[#E6EBE3] rounded-xl p-3 text-sm">
                <div className="flex justify-between font-semibold"><span className="text-[#B93838]">{o.id}</span><span>{formatRp(toAmount(o.total))}</span></div>
                <p className="text-xs text-[#6B7A6E]">{o.customer}, {o.date}</p>
                <p className="text-xs mt-1">{o.alert || 'Anomali terdeteksi.'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) {
  return (
    <div className={card}>
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-[#DFF0DD] text-[#25503D] flex items-center justify-center">{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{title}</p>
      </div>
      <p className="text-xl md:text-2xl font-semibold text-[#16291D] tabular-nums break-words mt-2">{value}</p>
    </div>
  );
}