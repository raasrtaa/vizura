'use client';
import { useState, useMemo, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import {
  Search, Plus, Trash2, Edit3, X, ChevronLeft, ChevronRight, Check,
  AlertTriangle, FlaskConical, Droplets, LayoutGrid, LayoutList,
  CheckCircle2, Star
} from 'lucide-react';
import { Product, photoFor } from '../../data/productsData';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';
const control = 'px-3 py-2 text-sm rounded-xl border border-[#E6EBE3] bg-white text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]';
const overlay = 'fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-[#0F2318]/40 backdrop-blur-sm sm:p-4';
const primary = 'cursor-pointer flex items-center justify-center gap-2 bg-[#25503D] text-white text-sm font-medium rounded-xl px-4 py-2.5 hover:bg-[#1D4231] disabled:opacity-60';
const secondary = 'cursor-pointer text-sm font-medium text-[#6B7A6E] border border-[#E6EBE3] rounded-xl px-4 py-2.5 hover:bg-[#EEF4EA]';

type StockStatus = 'Tersedia' | 'Menipis' | 'Habis';
type SortKey = 'name' | 'price' | 'rating' | 'stock' | 'sales' | 'date';

const SORT_OPTIONS: [string, string][] = [
  ['sales-desc', 'Produk terlaris'], ['sales-asc', 'Kurang laris'],
  ['name-asc', 'Nama A–Z'], ['name-desc', 'Nama Z–A'],
  ['price-asc', 'Harga terendah'], ['price-desc', 'Harga tertinggi'],
  ['rating-desc', 'Rating tertinggi'], ['rating-asc', 'Rating terendah'],
  ['stock-asc', 'Stok tersedikit'], ['stock-desc', 'Stok terbanyak'],
  ['date-desc', 'Rilis terbaru'], ['date-asc', 'Rilis terlama'],
];

const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

function stockStatus(s: number): { label: StockStatus; cls: string } {
  if (s === 0) return { label: 'Habis', cls: 'bg-[#FBE9E9] text-[#B93838]' };
  if (s <= 20) return { label: 'Menipis', cls: 'bg-amber-50 text-amber-700' };
  return { label: 'Tersedia', cls: 'bg-[#DFF0DD] text-[#25503D]' };
}

interface ModalProps {
  mode: 'add' | 'edit';
  initial?: Product;
  availableCategories: string[];
  onClose: () => void;
  onSave: (p: Product) => Promise<void>;
}

function ProductModal({ mode, initial, availableCategories, onClose, onSave }: ModalProps) {
  const categories = availableCategories.length ? availableCategories : ['Skincare'];
  const [form, setForm] = useState<Omit<Product, 'id'>>(() => initial ? { ...initial } : {
    name: '', category: categories[0] as Product['category'], price: 0, stock: 0, sales: 0,
    rating: 4.5, bpom: '', imageUrl: '', launchDate: new Date().toISOString().split('T')[0],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stockWarning, setStockWarning] = useState('');
  const [saving, setSaving] = useState(false);

  function set(k: keyof typeof form, v: string | number) {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: '' }));
    setStockWarning('');
  }

  async function handleSubmit() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Nama produk wajib diisi';
    if (!form.price || form.price <= 0) e.price = 'Harga tidak valid';
    if (form.stock < 0) e.stock = 'Stok tidak boleh negatif';
    if (form.sales < 0) e.sales = 'Penjualan tidak boleh negatif';
    if (form.rating < 0 || form.rating > 5) e.rating = 'Rating harus 0 sampai 5';
    if (!form.bpom?.trim()) e.bpom = 'Nomor BPOM wajib diisi';
    if (Object.keys(e).length) { setErrors(e); return; }

    let finalStock = form.stock;
    if (mode === 'edit' && initial) {
      const sold = form.sales - initial.sales;
      if (sold > initial.stock) {
        setStockWarning(`Stok tidak mencukupi. Anda menambah penjualan ${sold} unit, tapi stok hanya ${initial.stock} unit.`);
        return;
      }
      finalStock = initial.stock - sold;
    }

    setSaving(true);
    await onSave({
      ...form,
      id: initial?.id ?? `P${Date.now().toString(36).toUpperCase()}`,
      stock: finalStock,
      imageUrl: form.imageUrl || photoFor('Serum' as never, Math.floor(Math.random() * 3)),
    });
    setSaving(false);
  }

  const renderField = (label: string, k: keyof typeof form, type = 'text', placeholder = '', disabled = false, step?: string) => (
    <label className="flex flex-col gap-1 text-xs text-[#6B7A6E]">
      {label}
      <input
        type={type} step={step} disabled={disabled} placeholder={placeholder}
        value={String(form[k] ?? '')}
        onChange={e => set(k, type === 'number' ? Number(e.target.value) : e.target.value)}
        className={`${control} w-full disabled:bg-gray-100 disabled:cursor-not-allowed`}
      />
      {errors[k] && <span className="text-[#B93838]">{errors[k]}</span>}
    </label>
  );

  return (
    <div className={overlay} onClick={onClose}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 md:p-6 flex flex-col gap-3" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#16291D]">{mode === 'add' ? 'Tambah produk' : 'Edit produk'}</h2>
          <button onClick={onClose} aria-label="Tutup" className="cursor-pointer p-2 rounded-full bg-[#EEF4EA] text-[#25503D]"><X size={16} /></button>
        </div>
        {stockWarning && <p className="text-xs bg-[#FBE9E9] text-[#B93838] p-3 rounded-xl">{stockWarning}</p>}
        {form.imageUrl && <img src={form.imageUrl} alt="Pratinjau" className="w-full h-36 object-contain rounded-xl bg-[#F4F7F2]" />}
        {renderField('Nama produk', 'name', 'text', 'cth. Vitamin C Serum 20%')}
        <label className="flex flex-col gap-1 text-xs text-[#6B7A6E]">
          Kategori
          <select value={form.category} onChange={e => set('category', e.target.value)} className={`${control} cursor-pointer`}>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          {renderField('Harga (Rp)', 'price', 'number', '150000')}
          {renderField(mode === 'edit' ? 'Stok (otomatis)' : 'Stok (unit)', 'stock', 'number', '100', mode === 'edit')}
          {renderField('Total terjual', 'sales', 'number', '0')}
          {renderField('Rating (0–5)', 'rating', 'number', '4.5', false, '0.1')}
        </div>
        {renderField('Nomor BPOM', 'bpom', 'text', 'NA18241300XXX')}
        {renderField('Tanggal rilis', 'launchDate', 'date')}
        {renderField('URL foto (opsional)', 'imageUrl', 'text', 'https://...')}
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className={`${secondary} flex-1`}>Batal</button>
          <button onClick={handleSubmit} disabled={saving} className={`${primary} flex-1`}>
            <Check size={15} /> {saving ? 'Menyimpan...' : 'Simpan produk'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteModal({ name, onClose, onConfirm }: { name: string; onClose: () => void; onConfirm: () => void }) {
  return (
    <div className={overlay} onClick={onClose}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-semibold text-[#16291D] mb-1">Hapus produk?</h2>
        <p className="text-sm text-[#6B7A6E] mb-5">“{name}” akan dihapus permanen dari database.</p>
        <div className="flex gap-3">
          <button onClick={onClose} className={`${secondary} flex-1`}>Batal</button>
          <button onClick={onConfirm} className="cursor-pointer flex-1 rounded-xl bg-[#B93838] text-white text-sm font-medium py-2.5">Hapus produk</button>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [stockFilter, setStockFilter] = useState('Semua');
  const [yearFilter, setYearFilter] = useState('Semua');
  const [sortBy, setSortBy] = useState<SortKey>('sales');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [modal, setModal] = useState<{ type: 'add' | 'edit'; product?: Product } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
    async function loadData() {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
        const data = await res.json();
        if (Array.isArray(data)) setProducts(data);
      } catch (err) {
        console.error('Gagal memuat produk:', err);
      }
    }
    loadData();
  }, []);

  const categories = useMemo(() => Array.from(new Set(products.map(p => String(p.category)))), [products]);
  const years = useMemo(
    () => Array.from(new Set(products.map(p => p.launchDate?.substring(0, 4)).filter(Boolean) as string[])).sort().reverse(),
    [products]
  );

  const totalStock = products.reduce((a, p) => a + p.stock, 0);
  const lowStock = products.filter(p => p.stock > 0 && p.stock <= 20).length;
  const outOfStock = products.filter(p => p.stock === 0).length;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const value = (p: Product) => sortBy === 'date' ? new Date(p.launchDate || 0).getTime() : Number(p[sortBy as 'price']);
    return products
      .filter(p =>
        (p.name.toLowerCase().includes(q) || String(p.id).toLowerCase().includes(q)) &&
        (activeCategory === 'Semua' || p.category === activeCategory) &&
        (stockFilter === 'Semua' || stockStatus(p.stock).label === stockFilter) &&
        (yearFilter === 'Semua' || p.launchDate?.startsWith(yearFilter))
      )
      .sort((a, b) => {
        const c = sortBy === 'name' ? a.name.localeCompare(b.name) : value(a) - value(b);
        return sortDir === 'asc' ? c : -c;
      });
  }, [products, search, activeCategory, stockFilter, yearFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function showToast(msg: string, error?: boolean) {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleSave(p: Product) {
    const isEdit = products.some(x => x.id === p.id);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setProducts(prev => isEdit ? prev.map(x => x.id === p.id ? p : x) : [p, ...prev]);
      setModal(null);
      showToast(`Produk berhasil ${isEdit ? 'diperbarui' : 'disimpan'}`);
    } catch (err) {
      console.error(err);
      showToast('Produk gagal disimpan. Cek koneksi atau API, lalu coba lagi.', true);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setProducts(prev => prev.filter(p => p.id !== id));
      showToast('Produk berhasil dihapus');
    } catch (err) {
      console.error(err);
      showToast('Produk gagal dihapus. Cek koneksi atau API, lalu coba lagi.', true);
    }
    setDeleteTarget(null);
  }

  function toggleSort(col: SortKey) {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('asc'); }
  }

  if (!isMounted) return null;

  const actions = (p: Product) => (
    <div className="flex gap-1">
      <button onClick={() => setModal({ type: 'edit', product: p })} aria-label={`Edit ${p.name}`} className="cursor-pointer p-1.5 rounded-lg border border-[#E6EBE3] bg-white text-[#25503D] hover:bg-[#DFF0DD]"><Edit3 size={14} /></button>
      <button onClick={() => setDeleteTarget(p)} aria-label={`Hapus ${p.name}`} className="cursor-pointer p-1.5 rounded-lg border border-[#E6EBE3] bg-white text-[#B93838] hover:bg-[#FBE9E9]"><Trash2 size={14} /></button>
    </div>
  );

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />
      <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Produk</h1>
            <p className="text-sm text-[#6B7A6E]">{products.length} produk</p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <div className="relative grow">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6F9955]" />
              <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Cari nama atau ID produk..." aria-label="Cari produk" className={`${control} w-full sm:w-60 pl-9`} />
            </div>
            <button onClick={() => setModal({ type: 'add' })} className={primary}><Plus size={16} /> Tambah produk</button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <SummaryCard label="Total ragam" value={products.length} icon={<FlaskConical size={16} />} />
          <SummaryCard label="Stok gudang" value={totalStock} icon={<Droplets size={16} />} />
          <SummaryCard label="Stok menipis" value={lowStock} icon={<AlertTriangle size={16} />} alert={lowStock > 0} />
          <SummaryCard label="Stok kosong" value={outOfStock} icon={<Trash2 size={16} />} alert={outOfStock > 0} />
        </div>

        <div className="flex gap-1 bg-[#F4F7F2] p-1 rounded-xl overflow-x-auto">
          {['Semua', ...categories].map(c => (
            <button key={c} onClick={() => { setActiveCategory(c); setPage(1); }} className={`cursor-pointer shrink-0 px-4 py-1.5 rounded-lg text-sm ${activeCategory === c ? 'bg-white text-[#16291D] font-medium shadow-sm' : 'text-[#6B7A6E]'}`}>
              {c === 'Semua' ? 'Semua produk' : c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 justify-end">
          <select aria-label="Tahun rilis" value={yearFilter} onChange={e => { setYearFilter(e.target.value); setPage(1); }} className={`${control} cursor-pointer`}>
            <option value="Semua">Semua tahun</option>
            {years.map(y => <option key={y} value={y}>Rilis {y}</option>)}
          </select>
          <select aria-label="Status stok" value={stockFilter} onChange={e => { setStockFilter(e.target.value); setPage(1); }} className={`${control} cursor-pointer`}>
            <option value="Semua">Semua stok</option>
            {['Tersedia', 'Menipis', 'Habis'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Urutkan" value={`${sortBy}-${sortDir}`} onChange={e => {
            const [by, dir] = e.target.value.split('-');
            setSortBy(by as SortKey);
            setSortDir(dir as 'asc' | 'desc');
            setPage(1);
          }} className={`${control} cursor-pointer`}>
            {SORT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <div className="flex gap-1 p-1 border border-[#E6EBE3] rounded-xl">
            {([['grid', LayoutGrid], ['list', LayoutList]] as const).map(([key, Icon]) => (
              <button key={key} onClick={() => setView(key)} aria-label={`Tampilan ${key}`} className={`cursor-pointer p-1.5 rounded-lg ${view === key ? 'bg-[#25503D] text-white' : 'text-[#6B7A6E]'}`}><Icon size={15} /></button>
            ))}
          </div>
        </div>

        {filtered.length === 0 && <p className="py-12 text-center text-sm text-[#6B7A6E]">Tidak ada produk yang cocok.</p>}

        {view === 'grid' ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {paginated.map(p => {
              const { label, cls } = stockStatus(p.stock);
              return (
                <div key={p.id} className={`${card} p-2.5 flex flex-col hover:border-[#7BA05A] transition-colors`}>
                  <div className="relative aspect-square rounded-xl bg-[#F4F7F2] overflow-hidden">
                    <img src={p.imageUrl || undefined} alt={p.name} className="w-full h-full object-cover" />
                    <span className={`absolute top-2 left-2 text-xs font-medium px-2 py-0.5 rounded-lg ${cls}`}>{label}</span>
                  </div>
                  <div className="px-1 pt-2.5 flex flex-col gap-1.5 flex-1">
                    <p className="text-sm font-medium text-[#16291D] line-clamp-2">{p.name}</p>
                    <div className="flex flex-wrap items-center justify-between gap-1 mt-auto">
                      <p className="font-semibold text-[#25503D]">{fmt(p.price)}</p>
                      <span className="flex items-center gap-1 text-xs text-[#16291D]"><Star size={12} className="text-amber-400 fill-amber-400" /> {p.rating}</span>
                    </div>
                    <p className="text-xs text-[#6B7A6E]">Stok <b className="text-[#16291D] mr-3">{p.stock}</b> Terjual <b className="text-[#16291D]">{p.sales}</b></p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-[#6B7A6E] truncate">{p.category}</span>
                      {actions(p)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E6EBE3]">
            <table className="w-full min-w-[640px] text-sm text-left">
              <thead className="bg-[#F4F7F2] text-xs text-[#6B7A6E]">
                <tr>
                  {([['Produk', 'name'], ['Rating', 'rating'], ['Harga', 'price'], ['Stok', 'stock'], ['Terjual', 'sales']] as const).map(([label, key]) => (
                    <th key={key} className="py-3 px-3 font-medium">
                      <button onClick={() => toggleSort(key)} className="cursor-pointer">{label} {sortBy === key ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</button>
                    </th>
                  ))}
                  <th className="py-3 px-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(p => (
                  <tr key={p.id} className="border-t border-[#E6EBE3] hover:bg-[#F4F7F2]">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-3">
                        <img src={p.imageUrl || undefined} alt={p.name} className="w-11 h-11 rounded-lg object-cover bg-[#F4F7F2]" />
                        <div>
                          <p className="font-medium text-[#16291D] line-clamp-1">{p.name}</p>
                          <p className="text-xs text-[#6B7A6E]">{p.id}, {p.category}, BPOM {p.bpom}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3">{p.rating}</td>
                    <td className="py-2 px-3 whitespace-nowrap font-semibold text-[#25503D]">{fmt(p.price)}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{p.stock} <span className={`text-xs px-2 py-0.5 rounded-lg ${stockStatus(p.stock).cls}`}>{stockStatus(p.stock).label}</span></td>
                    <td className="py-2 px-3">{p.sales}</td>
                    <td className="py-2 px-3">{actions(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 text-xs text-[#6B7A6E]">
          <p>Menampilkan {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} dari {filtered.length}</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(safePage - 1)} disabled={safePage === 1} aria-label="Sebelumnya" className="cursor-pointer p-1.5 border border-[#E6EBE3] rounded-lg disabled:opacity-40"><ChevronLeft size={14} /></button>
            <span>Hal {safePage} / {totalPages}</span>
            <button onClick={() => setPage(safePage + 1)} disabled={safePage === totalPages} aria-label="Berikutnya" className="cursor-pointer p-1.5 border border-[#E6EBE3] rounded-lg disabled:opacity-40"><ChevronRight size={14} /></button>
          </div>
        </div>
      </main>

      {modal && <ProductModal mode={modal.type} initial={modal.product} availableCategories={categories} onClose={() => setModal(null)} onSave={handleSave} />}
      {deleteTarget && <DeleteModal name={deleteTarget.name} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteConfirm} />}

      {toast && (
        <div role="status" className={`fixed top-4 left-4 right-4 sm:left-auto sm:right-6 z-[90] flex items-center gap-2 text-white text-sm px-4 py-3 rounded-xl shadow-xl ${toast.error ? 'bg-[#B93838]' : 'bg-[#25503D]'}`}>
          {toast.error ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />} {toast.msg}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, icon, alert }: { label: string; value: number; icon: React.ReactNode; alert?: boolean }) {
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${alert ? 'bg-[#FBE9E9] text-[#B93838]' : 'bg-[#DFF0DD] text-[#25503D]'}`}>{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{label}</p>
      </div>
      <p className="text-3xl font-semibold text-[#16291D] tabular-nums mt-2">{value.toLocaleString('id-ID')}</p>
    </div>
  );
}