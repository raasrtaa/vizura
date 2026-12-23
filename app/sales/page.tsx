'use client';
import { useState, useRef, useEffect, useMemo } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import AiChat from '../../components/AiChat';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, Cell } from 'recharts';
import {
  Download, TrendingUp, Target, ShoppingCart, DollarSign,
  Calendar, ChevronDown, X, Eye, Star, ChevronRight, CheckCircle
} from 'lucide-react';
import { Product } from '../../data/productsData';
import { Order, MONTHS, formatRp, yearOf, monthOf, isSale, totalOf, fetchOrders } from '../../data/orderUtils';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3] p-4 md:p-5 min-w-0';
const tip = { borderRadius: 12, border: '1px solid #E6EBE3', fontSize: 12 };
const overlay = 'fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F2318]/40 backdrop-blur-sm';
const sheet = 'bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto p-5 md:p-6 relative';
const closeBtn = 'absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-[#EEF4EA] text-[#25503D] cursor-pointer';

export default function SalesAnalyticsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('Semua');
  const [exportStatus, setExportStatus] = useState<'idle' | 'done'>('idle');
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    async function loadData() {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        const data = await res.json();
        if (Array.isArray(data)) setProducts(data);
      } catch (err) {
        console.error('Gagal memuat produk', err);
      }
    }
    loadData();
    fetchOrders().then(setOrders).catch(console.error);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setIsFilterOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const years = Array.from(new Set(orders.map(o => yearOf(o.date)))).sort();
  const periodOrders = orders.filter(o => selectedFilter === 'Semua' || yearOf(o.date) === selectedFilter);
  const sales = periodOrders.filter(isSale);
  const revenue = totalOf(sales);
  const done = periodOrders.filter(o => o.status === 'Selesai').length;

  const sortedProducts = useMemo(
    () => [...products].sort((a, b) => b.sales * b.price - a.sales * a.price),
    [products]
  );
  const visibleProducts = showAllProducts ? sortedProducts : sortedProducts.slice(0, 4);

  const categorySales = useMemo(() => {
    const catMap: Record<string, number> = {};
    products.forEach(p => { catMap[p.category] = (catMap[p.category] || 0) + p.price * p.sales; });
    const colors = ['#25503D', '#4C8458', '#7BA05A', '#A6C582', '#C3DCA2'];
    return Object.entries(catMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value], i) => ({ name, value, color: colors[i] }));
  }, [products]);

  const chartData = (selectedFilter === 'Semua' ? years : MONTHS).map(name => ({
    name,
    nilai: totalOf(sales.filter(o => selectedFilter === 'Semua' ? yearOf(o.date) === name : monthOf(o.date) === name)),
  }));
  const statuses = ['Selesai', 'Dikirim', 'Diproses', 'Ditahan', 'Dibatalkan'].map(label => ({
    label, count: periodOrders.filter(o => o.status === label).length,
  }));

  function handleExport() {
    if (exportStatus !== 'idle' || sortedProducts.length === 0) return;
    const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows: (string | number)[][] = [
      ['Produk', 'Kategori', 'Harga (Rp)', 'Terjual', 'Stok', 'Omset (Rp)'],
      ...sortedProducts.map(p => [p.name, p.category, p.price, p.sales, p.stock, p.price * p.sales]),
    ];
    // Pemisah ";" dan BOM agar langsung rapi di Excel berbahasa Indonesia
    const csv = '\uFEFF' + rows.map(r => r.map(cell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `Penjualan_Produk_Vizura_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportStatus('done');
    setTimeout(() => setExportStatus('idle'), 2500);
  }

  if (!isMounted) return null;

  return (
    <div className={sans.className}>
      <div className="flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0">
        <Navbar />

        <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4 mb-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Analitik penjualan</h1>
              <p className="text-sm text-[#6B7A6E]">Analisis mendalam performa penjualan produk</p>
            </div>
            <div className="flex gap-2" ref={filterRef}>
              <div className="relative">
                <button onClick={() => setIsFilterOpen(v => !v)} className="cursor-pointer flex items-center gap-2 text-sm font-medium text-[#25503D] border border-[#E6EBE3] px-3.5 py-2 rounded-xl hover:bg-[#EEF4EA]">
                  <Calendar size={15} /> {selectedFilter === 'Semua' ? 'Semua tahun' : `Tahun ${selectedFilter}`} <ChevronDown size={14} />
                </button>
                {isFilterOpen && (
                  <div className="absolute top-11 left-0 sm:left-auto sm:right-0 w-48 bg-white border border-[#E6EBE3] shadow-xl rounded-xl py-1.5 z-20">
                    {['Semua', ...years].map(filter => (
                      <button key={filter} onClick={() => { setSelectedFilter(filter); setIsFilterOpen(false); }} className="cursor-pointer w-full flex items-center justify-between px-4 py-2 text-sm text-[#16291D] hover:bg-[#EEF4EA]">
                        {filter === 'Semua' ? 'Semua tahun' : `Tahun ${filter}`}
                        {selectedFilter === filter && <CheckCircle size={14} className="text-[#4C8458]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={handleExport} disabled={products.length === 0} className="cursor-pointer flex items-center gap-2 text-sm font-medium text-white bg-[#25503D] px-3.5 py-2 rounded-xl disabled:opacity-60 disabled:cursor-not-allowed">
                {exportStatus === 'done' ? <CheckCircle size={15} /> : <Download size={15} />}
                {exportStatus === 'done' ? 'Terunduh' : 'Export CSV'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard title="Nilai penjualan" value={formatRp(revenue)} icon={<DollarSign size={16} />} />
            <StatCard title="Rata-rata order" value={formatRp(sales.length ? revenue / sales.length : 0)} icon={<ShoppingCart size={16} />} />
            <StatCard title="Jumlah pesanan" value={periodOrders.length.toLocaleString('id-ID')} icon={<Target size={16} />} />
            <StatCard title="Pesanan selesai" value={`${periodOrders.length ? (done / periodOrders.length * 100).toFixed(1) : 0}%`} icon={<TrendingUp size={16} />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`${card} lg:col-span-8 flex flex-col h-[360px] lg:h-auto lg:min-h-[420px]`}>
              <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                <div>
                  <h3 className="font-semibold text-[#16291D]">Tren penjualan</h3>
                  <p className="text-xs text-[#6B7A6E]">Dari data pesanan</p>
                </div>
              </div>
              <div className="grow min-h-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={1}>
                  <AreaChart data={chartData} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6B7A6E' }} />
                    <YAxis hide />
                    <Tooltip contentStyle={tip} formatter={((value: number) => [formatRp(value), '']) as never} />
                    <Area type="monotone" dataKey="nilai" stroke="#25503D" strokeWidth={3} fill="#DFF0DD" fillOpacity={0.7} name="Penjualan" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={`${card} lg:col-span-4 flex flex-col gap-4`}>
              <h3 className="font-semibold text-[#16291D]">Status pesanan</h3>
              {statuses.map(st => (
                <div key={st.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-[#16291D]">{st.label}</span>
                    <span className="text-[#6B7A6E]">{st.count}</span>
                  </div>
                  <div className="h-2.5 bg-[#EEF4EA] rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${st.label === 'Ditahan' ? 'bg-[#B93838]' : 'bg-[#4C8458]'}`} style={{ width: `${periodOrders.length ? st.count / periodOrders.length * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`${card} lg:col-span-4`}>
              <h3 className="font-semibold text-[#16291D] ">Penjualan kategori</h3>
              <p className="text-xs text-[#6B7A6E] mb-3">Dari data katalog, semua waktu</p>
              <div className="h-48 mb-3">
                <ResponsiveContainer width="100%" height="100%" minWidth={1}>
                  <BarChart data={categorySales} layout="vertical">
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" hide />
                    <Tooltip cursor={{ fill: '#F4F7F2' }} contentStyle={tip} formatter={((value: number) => [formatRp(value), 'Penjualan']) as never} />
                    <Bar dataKey="value" radius={[0, 6, 6, 0] as [number, number, number, number]} barSize={18}>
                      {categorySales.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2">
                {categorySales.map(item => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2 text-[#16291D] min-w-0">
                      <span className="w-2.5 h-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="text-[#6B7A6E] tabular-nums whitespace-nowrap">{formatRp(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${card} lg:col-span-8`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-[#16291D]">Produk teratas (katalog)</h3>
                <button onClick={() => setShowAllProducts(v => !v)} className="cursor-pointer flex items-center gap-1 text-sm text-[#25503D] border border-[#E6EBE3] px-3 py-1.5 rounded-lg hover:bg-[#EEF4EA]">
                  {showAllProducts ? 'Sembunyikan' : 'Lihat semua'}
                  <ChevronRight size={13} className={showAllProducts ? 'rotate-90' : ''} />
                </button>
              </div>
              <div className="overflow-auto max-h-[500px]">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="sticky top-0 bg-[#F4F7F2]">
                    <tr className="text-xs text-[#6B7A6E]">
                      <th className="py-2.5 px-3 font-medium">Produk</th>
                      <th className="py-2.5 px-3 font-medium text-center">Terjual</th>
                      <th className="py-2.5 px-3 font-medium text-right">Omset</th>
                      <th className="py-2.5 px-3 font-medium text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleProducts.map(product => (
                      <tr key={product.id} className="border-t border-[#E6EBE3] hover:bg-[#F4F7F2]">
                        <td className="py-3 px-3">
                          <p className="font-medium text-[#16291D] line-clamp-1">{product.name}</p>
                          <p className="text-xs text-[#6B7A6E]">{product.category}</p>
                        </td>
                        <td className="py-3 px-3 text-center text-[#16291D] tabular-nums">{product.sales.toLocaleString('id-ID')}</td>
                        <td className="py-3 px-3 text-right font-semibold text-[#25503D] whitespace-nowrap tabular-nums">{formatRp(product.price * product.sales)}</td>
                        <td className="py-3 px-3 text-center">
                          <button onClick={() => setSelectedProduct(product)} className="cursor-pointer inline-flex items-center gap-1 text-xs text-[#25503D] border border-[#E6EBE3] px-2.5 py-1.5 rounded-lg hover:bg-[#25503D] hover:text-white">
                            <Eye size={12} /> Detail
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {visibleProducts.length === 0 && <p className="py-10 text-center text-sm text-[#6B7A6E]">Mencari data produk...</p>}
              </div>
            </div>
          </div>
        </main>
      </div>

      {selectedProduct && (
        <div className={overlay} onClick={() => setSelectedProduct(null)}>
          <div className={`${sheet} flex flex-col gap-4`} onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedProduct(null)} aria-label="Tutup" className={closeBtn}><X size={16} /></button>
            <div className="pr-10">
              <p className="text-xs text-[#4C8458]">{selectedProduct.category}</p>
              <h2 className="text-lg font-semibold text-[#16291D]">{selectedProduct.name}</h2>
              <p className="flex items-center gap-1 text-sm text-[#6B7A6E]">
                <Star size={14} className="text-amber-400 fill-amber-400" /> {selectedProduct.rating}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-[#EEF4EA] rounded-xl p-3">
                <p className="text-xs text-[#6B7A6E]">Terjual</p>
                <p className="text-lg font-semibold text-[#16291D]">{selectedProduct.sales.toLocaleString('id-ID')} unit</p>
              </div>
              <div className="bg-[#EEF4EA] rounded-xl p-3">
                <p className="text-xs text-[#6B7A6E]">Sisa stok</p>
                <p className={`text-lg font-semibold ${selectedProduct.stock < 50 ? 'text-[#B93838]' : 'text-[#16291D]'}`}>{selectedProduct.stock.toLocaleString('id-ID')}</p>
              </div>
            </div>
            <div className="bg-[#DFF0DD] rounded-xl p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#3B5936]">Estimasi total pendapatan</p>
                <p className="text-xl font-semibold text-[#25503D]">{formatRp(selectedProduct.price * selectedProduct.sales)}</p>
              </div>
              {selectedProduct.stock < 50 && <span className="text-xs font-medium bg-[#FBE9E9] text-[#B93838] px-2 py-1 rounded-lg">Stok kritis</span>}
            </div>
          </div>
        </div>
      )}

      <div className="fixed z-50">
        <AiChat />
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) {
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