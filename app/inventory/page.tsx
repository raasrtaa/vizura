'use client';
import { useMemo, useState, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import { Package, AlertTriangle, TrendingDown, CheckCircle, X, ClipboardList, Check } from 'lucide-react';
import { Product } from '../../data/productsData';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';
const field = 'w-full px-3.5 py-2.5 text-sm rounded-xl border text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]';

interface POItem {
  productId: string;
  productName: string;
  category: string;
  currentStock: number;
  minStock: number;
}

function POModal({ item, onClose, onSubmit }: { item: POItem; onClose: () => void; onSubmit: (qty: number, supplier: string, note: string) => void }) {
  const [qty, setQty] = useState(String(item.minStock * 3));
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const suggestedQty = item.minStock * 3 - item.currentStock;

  function handleSubmit() {
    const e: Record<string, string> = {};
    if (!qty || isNaN(Number(qty)) || Number(qty) <= 0) e.qty = 'Jumlah harus > 0';
    if (!supplier.trim()) e.supplier = 'Nama supplier wajib diisi';
    if (Object.keys(e).length) { setErrors(e); return; }
    onSubmit(Number(qty), supplier.trim(), note.trim());
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-[#0F2318]/40 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 md:p-6 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 bg-[#DFF0DD] text-[#25503D] rounded-xl flex items-center justify-center"><ClipboardList size={18} /></div>
            <div>
              <h2 className="font-semibold text-[#16291D]">Buat purchase order</h2>
              <p className="text-xs text-[#6B7A6E]">{item.category}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Tutup" className="cursor-pointer w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-[#EEF4EA] text-[#25503D]"><X size={16} /></button>
        </div>

        <div className="bg-[#F4F7F2] rounded-2xl p-4">
          <p className="text-sm font-medium text-[#16291D]">{item.productName}</p>
          <p className="text-xs text-[#6B7A6E] mt-1">
            Stok <span className="font-semibold text-[#B93838]">{item.currentStock} unit</span>, batas minimum <span className="font-semibold text-[#16291D]">{item.minStock} unit</span>
          </p>
          <p className="text-xs text-[#25503D] bg-[#DFF0DD] rounded-lg p-2.5 mt-3">
            Disarankan memesan <strong>{suggestedQty > 0 ? suggestedQty : item.minStock * 2} unit</strong> untuk mencapai stok aman.
          </p>
        </div>

        <label className="text-xs text-[#6B7A6E] flex flex-col gap-1.5">
          Jumlah order (unit)
          <input type="number" min="1" value={qty} onChange={e => { setQty(e.target.value); setErrors(er => ({ ...er, qty: '' })); }} className={`${field} ${errors.qty ? 'border-[#B93838]' : 'border-[#E6EBE3]'}`} />
          {errors.qty && <span className="text-[#B93838]">{errors.qty}</span>}
        </label>
        <label className="text-xs text-[#6B7A6E] flex flex-col gap-1.5">
          Nama supplier
          <input type="text" value={supplier} placeholder="Contoh: PT Kosmetik Nusantara" onChange={e => { setSupplier(e.target.value); setErrors(er => ({ ...er, supplier: '' })); }} className={`${field} ${errors.supplier ? 'border-[#B93838]' : 'border-[#E6EBE3]'}`} />
          {errors.supplier && <span className="text-[#B93838]">{errors.supplier}</span>}
        </label>
        <label className="text-xs text-[#6B7A6E] flex flex-col gap-1.5">
          Catatan (opsional)
          <textarea value={note} rows={2} placeholder="Instruksi khusus untuk supplier..." onChange={e => setNote(e.target.value)} className={`${field} border-[#E6EBE3] resize-none`} />
        </label>

        <div className="flex gap-3">
          <button onClick={onClose} className="cursor-pointer flex-1 py-3 rounded-xl border border-[#E6EBE3] text-sm font-medium text-[#6B7A6E]">Batal</button>
          <button onClick={handleSubmit} className="cursor-pointer flex-1 py-3 rounded-xl bg-[#25503D] text-white text-sm font-medium hover:bg-[#1D4231]">Kirim PO</button>
        </div>
      </div>
    </div>
  );
}

function SuccessToast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 z-[90] max-w-sm mx-auto sm:mx-0 bg-white border border-[#C5D1B5] shadow-xl rounded-2xl px-4 py-3 flex items-center gap-3">
      <Check size={20} className="text-[#4C8458] shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#16291D]">PO berhasil dibuat</p>
        <p className="text-xs text-[#6B7A6E] truncate">{message}</p>
      </div>
      <button onClick={onClose} aria-label="Tutup" className="cursor-pointer text-[#6B7A6E] p-1 shrink-0"><X size={16} /></button>
    </div>
  );
}

export default function InventoryInsightsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [rawProducts, setRawProducts] = useState<Product[]>([]);
  const [poTarget, setPoTarget] = useState<POItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [poHistory, setPoHistory] = useState<{ id: string; qty: number; supplier: string; note: string }[]>([]);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
    async function loadData() {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) setRawProducts(data);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadData();
  }, []);

  const { chartData, warnings, metrics } = useMemo(() => {
    let needRestock = 0;
    let slowMoving = 0;
    const count = rawProducts.length || 1;
    const avgSales = rawProducts.reduce((sum, p) => sum + p.sales, 0) / count;
    const avgStock = rawProducts.reduce((sum, p) => sum + p.stock, 0) / count;

    const processed = rawProducts.map(p => {
      const minStock = Math.max(30, Math.floor(p.sales * 0.05));
      const isLowStock = p.stock <= minStock;
      if (isLowStock) needRestock++;
      if (p.stock > avgStock && p.sales < avgSales * 0.8) slowMoving++;
      return { id: p.id, name: p.name, stock: p.stock, min: minStock, category: p.category, isLowStock };
    });

    const sorted = [...processed].sort((a, b) => a.stock - b.stock);
    const bottom7 = sorted.slice(0, 7);
    const maxStock = Math.max(...bottom7.map(p => p.stock), 1);

    return {
      chartData: bottom7.map(p => ({ ...p, pct: Math.max(4, Math.round((p.stock / maxStock) * 100)) })),
      warnings: sorted.filter(p => p.isLowStock).slice(0, 5),
      metrics: { total: rawProducts.length, needRestock, slowMoving },
    };
  }, [rawProducts]);

  function handlePOSubmit(qty: number, supplier: string, note: string) {
    if (!poTarget) return;
    setPoHistory(h => [...h, { id: poTarget.productId, qty, supplier, note }]);
    setToast(`${qty} unit sedang diproses ke ${supplier}`);
    setPoTarget(null);
    setTimeout(() => setToast(null), 5000);
  }

  if (!isMounted) return null;

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />
      <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Kesehatan inventaris</h1>
          <p className="text-sm text-[#6B7A6E]">Peringatan stok dari {metrics.total} produk</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <InventoryCard title="Total SKU aktif" value={metrics.total} icon={<Package size={16} />} />
          <InventoryCard title="Perlu restock" value={metrics.needRestock} icon={<AlertTriangle size={16} />} alert={metrics.needRestock > 0} />
          <InventoryCard title="Produk slow-moving" value={metrics.slowMoving} icon={<TrendingDown size={16} />} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${card} lg:col-span-7 p-4 md:p-5 min-w-0`}>
            <h3 className="font-semibold text-[#16291D]">7 produk stok terendah</h3>
            <div className="flex gap-4 mt-1.5 mb-4 text-xs text-[#6B7A6E]">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#4C8458]" /> Stok aman</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-[#B93838]" /> Di bawah minimum</span>
            </div>
            <div className="flex flex-col gap-3">
              {chartData.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <p className="w-24 md:w-40 shrink-0 text-xs text-[#16291D] line-clamp-2" title={p.name}>{p.name}</p>
                  <div className="flex-1 h-3 bg-[#EEF4EA] rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${p.isLowStock ? 'bg-[#B93838]' : 'bg-[#4C8458]'}`} style={{ width: `${p.pct}%` }} />
                  </div>
                  <span className={`w-12 shrink-0 text-right text-sm font-semibold tabular-nums ${p.isLowStock ? 'text-[#B93838]' : 'text-[#16291D]'}`}>{p.stock}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`${card} lg:col-span-5 p-4 md:p-5 flex flex-col gap-3`}>
            <h3 className="font-semibold text-[#16291D]">Prioritas restock</h3>
            {warnings.length > 0 ? warnings.map(item => {
              const ordered = poHistory.some(h => h.id === item.id);
              return (
                <div key={item.id} className={`${card} p-3 flex flex-wrap items-center justify-between gap-3`}>
                  <div className="min-w-0">
                    <p className="text-xs text-[#6B7A6E]">{item.category}</p>
                    <p className="text-sm font-medium text-[#16291D] line-clamp-1" title={item.name}>{item.name}</p>
                    <p className="text-xs text-[#6B7A6E]"><span className="font-semibold text-[#B93838]">Sisa {item.stock}</span> / min {item.min}</p>
                  </div>
                  {ordered ? (
                    <button disabled className="cursor-not-allowed shrink-0 flex items-center gap-1.5 bg-[#DFF0DD] text-[#25503D] px-3 py-2 rounded-lg text-xs font-medium"><CheckCircle size={14} /> PO dibuat</button>
                  ) : (
                    <button
                      onClick={() => setPoTarget({ productId: item.id, productName: item.name, category: item.category, currentStock: item.stock, minStock: item.min })}
                      className="cursor-pointer shrink-0 bg-[#25503D] text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-[#1D4231]"
                    >
                      Buat PO
                    </button>
                  )}
                </div>
              );
            }) : (
              <div className="text-center p-6 bg-[#DFF0DD] rounded-2xl text-[#25503D]">
                <CheckCircle size={28} className="mx-auto mb-2" />
                <p className="font-semibold">Stok aman terkendali</p>
                <p className="text-xs">Semua produk di atas batas minimum.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {poTarget && <POModal item={poTarget} onClose={() => setPoTarget(null)} onSubmit={handlePOSubmit} />}
      {toast && <SuccessToast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function InventoryCard({ title, value, icon, alert }: { title: string; value: number; icon: React.ReactNode; alert?: boolean }) {
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${alert ? 'bg-[#FBE9E9] text-[#B93838]' : 'bg-[#DFF0DD] text-[#25503D]'}`}>{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{title}</p>
      </div>
      <p className="text-3xl font-semibold text-[#16291D] tabular-nums mt-2">{value}</p>
    </div>
  );
}