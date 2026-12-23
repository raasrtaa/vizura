'use client';
import { useState, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import { Store, MapPin, Bell, Shield, CheckCircle2 } from 'lucide-react';

const sans = Outfit({ subsets: ['latin'] });

const TABS = [
  { id: 'Profil Toko', icon: <Store size={16} /> },
  { id: 'Lokasi & Pengiriman', icon: <MapPin size={16} /> },
  { id: 'Notifikasi', icon: <Bell size={16} /> },
  { id: 'Keamanan', icon: <Shield size={16} /> },
];

const DEFAULTS = {
  storeName: 'Vizura Official Store',
  email: 'admin@vizura.com',
  phone: '0812-3456-7890',
  address: 'Jl. Jamin Ginting No. 123, Medan',
  postalCode: '20153',
  courier: 'JNE Express',
  alertEmail: 'inventory@vizura.com',
  appNotification: true,
  sessionHours: '24',
};

type FormKey = Exclude<keyof typeof DEFAULTS, 'appNotification'>;

const FIELDS: Record<string, { key: FormKey; label: string; type?: string }[]> = {
  'Profil Toko': [
    { key: 'storeName', label: 'Nama toko' },
    { key: 'email', label: 'Email kontak', type: 'email' },
    { key: 'phone', label: 'Nomor telepon', type: 'tel' },
  ],
  'Lokasi & Pengiriman': [
    { key: 'address', label: 'Alamat gudang utama' },
    { key: 'postalCode', label: 'Kode pos' },
    { key: 'courier', label: 'Kurir default' },
  ],
  Notifikasi: [{ key: 'alertEmail', label: 'Email peringatan stok menipis', type: 'email' }],
  Keamanan: [{ key: 'sessionHours', label: 'Sesi login kedaluwarsa (jam)', type: 'number' }],
};

export default function StoreSettingsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState('Profil Toko');
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState(DEFAULTS);
  const [saved, setSaved] = useState(DEFAULTS);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
  }, []);

  const isDirty = JSON.stringify(form) !== JSON.stringify(saved);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function handleSave() {
    // Belum tersambung ke database: tambahkan penyimpanan ke API/Supabase di sini
    setSaved(form);
    showToast('Perubahan diterapkan untuk sesi ini');
  }

  if (!isMounted) return null;

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />
      <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Pengaturan toko</h1>
          <p className="text-sm text-[#6B7A6E]">Konfigurasi identitas dan operasional toko</p>
        </div>

        <div className="flex gap-1 bg-[#F4F7F2] p-1 rounded-xl overflow-x-auto sm:self-start">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`cursor-pointer shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${activeTab === tab.id ? 'bg-white text-[#16291D] font-medium shadow-sm' : 'text-[#6B7A6E]'}`}>
              {tab.icon} {tab.id}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E6EBE3] p-4 md:p-6">
          <div className="max-w-lg flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-[#16291D]">{activeTab}</h2>
            {FIELDS[activeTab].map(f => (
              <label key={f.key} className="flex flex-col gap-1.5 text-sm text-[#6B7A6E]">
                {f.label}
                <input
                  type={f.type ?? 'text'}
                  value={form[f.key]}
                  onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#E6EBE3] rounded-xl text-sm text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]"
                />
              </label>
            ))}

            {activeTab === 'Notifikasi' && (
              <div className="bg-[#F4F7F2] p-4 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#16291D]">Notifikasi aplikasi</p>
                  <p className="text-xs text-[#6B7A6E]">Beritahu lewat ikon lonceng jika ada transaksi baru.</p>
                </div>
                <button
                  role="switch"
                  aria-checked={form.appNotification}
                  aria-label="Notifikasi aplikasi"
                  onClick={() => setForm(prev => ({ ...prev, appNotification: !prev.appNotification }))}
                  className={`cursor-pointer shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${form.appNotification ? 'bg-[#25503D]' : 'bg-gray-300'}`}
                >
                  <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${form.appNotification ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            )}

            {activeTab === 'Keamanan' && (
              <div className="bg-[#F4F7F2] p-4 rounded-xl flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-[#16291D]">Kata sandi</p>
                <button onClick={() => showToast('Ubah sandi belum tersedia')} className="cursor-pointer text-sm text-[#25503D] border border-[#C5D1B5] bg-white px-3 py-1.5 rounded-lg">Ubah sandi</button>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button onClick={() => setForm(saved)} disabled={!isDirty} className="cursor-pointer px-4 py-2.5 rounded-xl border border-[#E6EBE3] text-sm font-medium text-[#6B7A6E] disabled:opacity-40 disabled:cursor-not-allowed">Batal</button>
              <button onClick={handleSave} disabled={!isDirty} className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#25503D] text-white text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed">Simpan perubahan</button>
            </div>
          </div>
        </div>
      </main>

      {toast && (
        <div role="status" className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 z-[90] flex items-center gap-2 bg-[#25503D] text-white text-sm px-4 py-3 rounded-xl shadow-xl">
          <CheckCircle2 size={16} className="shrink-0" /> {toast}
        </div>
      )}
    </div>
  );
}