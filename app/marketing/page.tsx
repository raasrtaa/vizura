'use client';
import { useState, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import { supabase } from '../../lib/supabase';
import {
  Plus, Search, X, Edit3, Trash2, Tag, Sparkles,
  TrendingUp, CheckCircle2, AlertTriangle, Copy
} from 'lucide-react';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';
const field = 'w-full px-3 py-2.5 text-sm rounded-xl border border-[#E6EBE3] bg-white text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]';
const overlay = 'fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-[#0F2318]/40 backdrop-blur-sm sm:p-4';
const primary = 'cursor-pointer flex items-center justify-center gap-2 bg-[#25503D] text-white text-sm font-medium rounded-xl px-4 py-2.5 hover:bg-[#1D4231]';
const secondary = 'cursor-pointer text-sm font-medium text-[#6B7A6E] border border-[#E6EBE3] rounded-xl px-4 py-2.5 hover:bg-[#EEF4EA]';

// Bentuk data mengikuti tabel public.coupons
const COLUMNS = 'id, code, discountType:discount_type, discountValue:discount_value, minOrder:min_order, maxUse:max_use, used, status, expiry, appliesTo:applies_to';
const toRow = (c: Coupon) => ({
  id: c.id, code: c.code, discount_type: c.discountType, discount_value: c.discountValue,
  min_order: c.minOrder, max_use: c.maxUse, used: c.used, status: c.status, expiry: c.expiry, applies_to: c.appliesTo,
});
type DiscountType = 'Persen' | 'Nominal';
type CouponStatus = 'Aktif' | 'Dijeda' | 'Berakhir';
interface Coupon {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrder: number;
  maxUse: number;
  used: number;
  status: CouponStatus;
  expiry: string;
  appliesTo: string;
}

const emptyCoupon: Coupon = {
  id: '', code: '', discountType: 'Persen', discountValue: 0,
  minOrder: 0, maxUse: 100, used: 0, status: 'Aktif', expiry: '', appliesTo: 'Semua Produk'
};

const statusStyle: Record<CouponStatus, string> = {
  Aktif: 'bg-[#DFF0DD] text-[#25503D]',
  Dijeda: 'bg-amber-50 text-amber-700',
  Berakhir: 'bg-[#FBE9E9] text-[#B93838]',
};

const fmtRp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

// Kupon yang lewat tanggal atau kuotanya habis dianggap berakhir
const effectiveStatus = (c: Coupon): CouponStatus =>
  c.used >= c.maxUse || new Date(`${c.expiry}T23:59:59`) < new Date() ? 'Berakhir' : c.status;

export default function MarketingPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ type: 'add' | 'edit'; data: Coupon } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
    supabase.from('coupons').select(COLUMNS).order('expiry', { ascending: false }).then(({ data, error }) => {
      if (error) return showToast('Kupon gagal dimuat. Cek tabel coupons di Supabase.');
      setCoupons(data as unknown as Coupon[]);
    });
  }, []);

  const filteredCoupons = coupons.filter(c => c.code.toLowerCase().includes(search.toLowerCase()));
  const activeCount = coupons.filter(c => effectiveStatus(c) === 'Aktif').length;
  const totalUsed = coupons.reduce((sum, c) => sum + c.used, 0);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  async function handleSave(c: Coupon) {
    const isNew = modal?.type === 'add';
    const item = isNew ? { ...c, id: `C${Date.now()}` } : c;
    const table = supabase.from('coupons');
    const { error } = isNew ? await table.insert(toRow(item)) : await table.update(toRow(item)).eq('id', item.id);
    if (error) return showToast(`Gagal menyimpan: ${error.message}`);
    setCoupons(prev => isNew ? [item, ...prev] : prev.map(x => x.id === item.id ? item : x));
    showToast(isNew ? 'Kupon baru berhasil dibuat' : 'Perubahan kupon disimpan');
    setModal(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    setDeleteTarget(null);
    if (error) return showToast(`Gagal menghapus: ${error.message}`);
    setCoupons(prev => prev.filter(c => c.id !== id));
    showToast('Kupon dihapus');
  }

  async function handleCopy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Kode ${code} disalin`);
    } catch {
      showToast('Gagal menyalin, salin kode secara manual');
    }
  }

  function applyRecommendation() {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const expiry = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${lastDay}`;
    setModal({ type: 'add', data: { ...emptyCoupon, code: 'SKINCARE15', discountValue: 15, appliesTo: 'Skincare', expiry } });
  }

  if (!isMounted) return null;

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />
      <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Marketing & kupon</h1>
            <p className="text-sm text-[#6B7A6E]">Kelola diskon promosi untuk meningkatkan konversi</p>
          </div>
          <button onClick={() => setModal({ type: 'add', data: emptyCoupon })} className={primary}><Plus size={16} /> Buat kupon</button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <Stat label="Kupon aktif" value={activeCount} icon={<Tag size={16} />} />
          <Stat label="Total pemakaian" value={totalUsed} icon={<TrendingUp size={16} />} />
          <div className="col-span-2 lg:col-span-1 bg-[#25503D] text-white rounded-2xl p-4">
            <p className="flex items-center gap-1.5 text-xs text-[#C5D1B5]"><Sparkles size={13} /> Rekomendasi promo</p>
            <p className="font-semibold my-2">Diskon 15% skincare akhir bulan</p>
            <button onClick={applyRecommendation} className="cursor-pointer text-xs font-medium bg-white text-[#25503D] px-3 py-1.5 rounded-lg">Pakai rekomendasi</button>
          </div>
        </div>

        <div className={`${card} p-4 flex flex-col gap-3`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-[#16291D]">Daftar kode promosi</h3>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6F9955]" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari kode kupon..." aria-label="Cari kode kupon" className={`${field} pl-9`} />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E6EBE3]">
            <table className="w-full min-w-[720px] text-sm text-left">
              <thead className="bg-[#F4F7F2] text-xs text-[#6B7A6E]">
                <tr>
                  {['Kode kupon', 'Diskon', 'Target', 'Min. belanja', 'Pemakaian', 'Status', 'Aksi'].map(h => (
                    <th key={h} className="py-3 px-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredCoupons.map(c => {
                  const status = effectiveStatus(c);
                  return (
                    <tr key={c.id} className="border-t border-[#E6EBE3] hover:bg-[#F4F7F2]">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#16291D] tracking-wide">{c.code}</span>
                          <button onClick={() => handleCopy(c.code)} aria-label={`Salin ${c.code}`} className="cursor-pointer p-1 text-[#6F9955]"><Copy size={13} /></button>
                        </div>
                        <p className="text-xs text-[#6B7A6E]">Berlaku s.d. {c.expiry}</p>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#25503D] whitespace-nowrap">{c.discountType === 'Persen' ? `${c.discountValue}%` : fmtRp(c.discountValue)}</td>
                      <td className="py-3 px-3 whitespace-nowrap text-[#16291D]">{c.appliesTo}</td>
                      <td className="py-3 px-3 whitespace-nowrap text-[#6B7A6E]">{fmtRp(c.minOrder)}</td>
                      <td className="py-3 px-3 min-w-[120px]">
                        <p className="text-xs text-[#16291D]">{c.used} / {c.maxUse}</p>
                        <div className="h-1.5 bg-[#EEF4EA] rounded-full mt-1 overflow-hidden">
                          <div className="h-full bg-[#4C8458]" style={{ width: `${Math.min(100, (c.used / c.maxUse) * 100)}%` }} />
                        </div>
                      </td>
                      <td className="py-3 px-3"><span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${statusStyle[status]}`}>{status}</span></td>
                      <td className="py-3 px-3">
                        <div className="flex gap-1">
                          <button onClick={() => setModal({ type: 'edit', data: c })} aria-label={`Edit ${c.code}`} className="cursor-pointer p-1.5 rounded-lg border border-[#E6EBE3] text-[#25503D] hover:bg-[#DFF0DD]"><Edit3 size={14} /></button>
                          <button onClick={() => setDeleteTarget(c)} aria-label={`Hapus ${c.code}`} className="cursor-pointer p-1.5 rounded-lg border border-[#E6EBE3] text-[#B93838] hover:bg-[#FBE9E9]"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredCoupons.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-[#6B7A6E]">Tidak ada kupon yang cocok.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {modal && (
        <CouponModal
          mode={modal.type}
          initial={modal.data}
          takenCodes={coupons.filter(c => c.id !== modal.data.id).map(c => c.code)}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      {deleteTarget && (
        <div className={overlay} onClick={() => setDeleteTarget(null)}>
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-[#16291D] mb-1">Hapus kupon?</h3>
            <p className="text-sm text-[#6B7A6E] mb-5">Kupon <b className="text-[#16291D]">{deleteTarget.code}</b> akan dihapus.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className={`${secondary} flex-1`}>Batal</button>
              <button onClick={handleDelete} className="cursor-pointer flex-1 rounded-xl bg-[#B93838] text-white text-sm font-medium py-2.5">Hapus kupon</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 z-[90] flex items-center gap-2 bg-[#25503D] text-white text-sm px-4 py-3 rounded-xl shadow-xl">
          <CheckCircle2 size={16} className="shrink-0" /> {toast}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-[#DFF0DD] text-[#25503D] flex items-center justify-center">{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{label}</p>
      </div>
      <p className="text-3xl font-semibold text-[#16291D] tabular-nums mt-2">{value.toLocaleString('id-ID')}</p>
    </div>
  );
}

function CouponModal({ mode, initial, takenCodes, onClose, onSave }: {
  mode: 'add' | 'edit'; initial: Coupon; takenCodes: string[]; onClose: () => void; onSave: (c: Coupon) => void;
}) {
  const [form, setForm] = useState<Coupon>(initial);
  const [error, setError] = useState('');
  const set = (patch: Partial<Coupon>) => { setForm(f => ({ ...f, ...patch })); setError(''); };

  function handleSubmit() {
    const code = form.code.trim();
    if (!code || !form.expiry) return setError('Lengkapi kode dan tanggal berakhir.');
    if (takenCodes.includes(code)) return setError('Kode kupon sudah dipakai.');
    if (form.discountValue <= 0) return setError('Nilai diskon harus lebih dari 0.');
    if (form.discountType === 'Persen' && form.discountValue > 100) return setError('Diskon persen maksimal 100.');
    if (form.maxUse <= 0 || form.minOrder < 0) return setError('Batas pakai harus lebih dari 0 dan minimal belanja tidak boleh negatif.');
    onSave({ ...form, code });
  }

  const number = (label: string, key: 'discountValue' | 'minOrder' | 'maxUse') => (
    <label className="flex flex-col gap-1 text-xs text-[#6B7A6E]">
      {label}
      <input type="number" min="0" value={form[key] || ''} onChange={e => set({ [key]: Number(e.target.value) })} className={field} />
    </label>
  );

  const select = (label: string, value: string, options: string[], onChange: (v: string) => void) => (
    <label className="flex flex-col gap-1 text-xs text-[#6B7A6E]">
      {label}
      <select value={value} onChange={e => onChange(e.target.value)} className={`${field} cursor-pointer`}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <div className={overlay} onClick={onClose}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 md:p-6 flex flex-col gap-3" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold text-[#16291D]">{mode === 'add' ? 'Buat kupon baru' : 'Edit kupon'}</h2>
          <button onClick={onClose} aria-label="Tutup" className="cursor-pointer p-2 rounded-full bg-[#EEF4EA] text-[#25503D]"><X size={16} /></button>
        </div>
        {error && <p className="flex items-center gap-2 text-xs text-[#B93838] bg-[#FBE9E9] p-2.5 rounded-lg"><AlertTriangle size={14} className="shrink-0" /> {error}</p>}
        <label className="flex flex-col gap-1 text-xs text-[#6B7A6E]">
          Kode kupon
          <input value={form.code} onChange={e => set({ code: e.target.value.toUpperCase() })} placeholder="GLOWSALE20" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {select('Tipe diskon', form.discountType, ['Persen', 'Nominal'], v => set({ discountType: v as DiscountType }))}
          {number('Nilai diskon', 'discountValue')}
          {number('Min. belanja (Rp)', 'minOrder')}
          {number('Batas pakai', 'maxUse')}
          {select('Status', form.status, ['Aktif', 'Dijeda', 'Berakhir'], v => set({ status: v as CouponStatus }))}
          {select('Berlaku untuk', form.appliesTo, ['Semua Produk', 'Skincare', 'Makeup'], v => set({ appliesTo: v }))}
        </div>
        <label className="flex flex-col gap-1 text-xs text-[#6B7A6E]">
          Tanggal berakhir
          <input type="date" value={form.expiry} onChange={e => set({ expiry: e.target.value })} className={field} />
        </label>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className={`${secondary} flex-1`}>Batal</button>
          <button onClick={handleSubmit} className={`${primary} flex-1`}>Simpan kupon</button>
        </div>
      </div>
    </div>
  );
}